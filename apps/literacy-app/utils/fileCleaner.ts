// utils/fileCleaner.ts
type FilePathType = 'temp' | 'cache' | 'user' | 'network' | 'unknown';

function getFS() : any | null {
  // #ifdef MP-WEIXIN
  return wx.getFileSystemManager();
  // #endif
  // #ifndef MP-WEIXIN
  console.warn('[FileCleaner] 当前环境不是微信小程序，文件操作不可用');
  return null;
  // #endif
}

/**
 * 识别微信小程序文件路径类型。
 * 真机临时文件：wxfile://tmp_xxx
 * 真机缓存文件：wxfile://store_xxx
 * 真机用户文件：wxfile://usr/xxx（USER_DATA_PATH 下）
 * 开发者工具：http://tmp/xxx、http://store/xxx
 */
function classifyFilePath(filePath ?: string | null) : FilePathType {
  if (!filePath) return 'unknown';

  if (/^https?:\/\//i.test(filePath)) {
    if (/^https?:\/\/tmp\//i.test(filePath)) return 'temp';
    if (/^https?:\/\/store\//i.test(filePath)) return 'cache';
    return 'network';
  }

  if (/^wxfile:\/\//i.test(filePath)) {
    if (/^wxfile:\/\/tmp_/i.test(filePath)) return 'temp';
    if (/^wxfile:\/\/store_/i.test(filePath)) return 'cache';
    if (/^wxfile:\/\/usr\//i.test(filePath)) return 'user';
  }

  return 'unknown';
}

/** 兼容不同版本：有的错误对象没有 errCode，只有 errMsg */
function isNotFound(err : any) : boolean {
  return (
    err?.errCode === 1300002 ||
    /not found|no such file/i.test(String(err?.errMsg ?? ''))
  );
}

function removeSavedFileSafe(filePath : string) : Promise<void> {
  const fs = getFS();
  if (!fs) return Promise.resolve();

  return new Promise((resolve) => {
    fs.removeSavedFile({
      filePath,
      success: () => resolve(),
      fail: (err : any) => {
        if (!isNotFound(err)) {
          console.warn(`[removeSavedFile] 删除失败: ${filePath}`, err);
        }
        resolve();
      },
    });
  });
}

function unlinkUserFileSafe(filePath : string) : Promise<void> {
  const fs = getFS();
  if (!fs) return Promise.resolve();

  // #ifdef MP-WEIXIN
  const userDataPath = wx.env.USER_DATA_PATH;
  if (
    userDataPath &&
    !filePath.startsWith(userDataPath) &&
    !filePath.startsWith('wxfile://usr/')
  ) {
    console.warn(`[unlink] 非用户文件路径，跳过: ${filePath}`);
    return Promise.resolve();
  }
  // #endif

  return new Promise((resolve) => {
    fs.unlink({
      filePath,
      success: () => resolve(),
      fail: (err : any) => {
        if (!isNotFound(err)) {
          console.warn(`[unlink] 删除失败: ${filePath}`, err);
        }
        resolve();
      },
    });
  });
}

/** 清理单个 item 对应的本地图片（按路径类型自动选择策略） */
export async function removeLocalFile(
  item ?: { image ?: string | null; } | null
) : Promise<void> {
  if (!item?.image) return;

  switch (classifyFilePath(item.image)) {
    case 'temp':
      // 临时文件由系统自动回收，不主动删除
      return;
    case 'cache':
      await removeSavedFileSafe(item.image);
      return;
    case 'user':
      await unlinkUserFileSafe(item.image);
      return;
    case 'network':
      return;
    default:
      console.warn(`[removeLocalFile] 未知路径类型，跳过: ${item.image}`);
      return;
  }
}

/** 批量清理，限制并发数，避免同时打开过多文件句柄 */
export async function removeLocalFiles(
  list ?: Array<{ image ?: string | null; }> | null,
  concurrency = 8
) : Promise<{ total : number; processed : number; }> {
  if (!Array.isArray(list) || list.length === 0) {
    console.log('[removeLocalFiles] 没有需要清理的文件');
    return { total: 0, processed: 0 };
  }

  const validItems = list.filter((item) => item?.image);
  if (validItems.length === 0) {
    console.log('[removeLocalFiles] 列表中没有带 image 的文件');
    return { total: list.length, processed: 0 };
  }

  let cursor = 0;
  let processed = 0;

  const worker = async () : Promise<void> => {
    while (cursor < validItems.length) {
      const index = cursor++;
      await removeLocalFile(validItems[index]);
      processed++;
    }
  };

  const workers = Array.from(
    { length: Math.min(concurrency, validItems.length) },
    () => worker()
  );
  await Promise.allSettled(workers);

  console.log(
    `[removeLocalFiles] 清理完毕：处理 ${processed}/${validItems.length} 个文件`
  );
  return { total: list.length, processed };
}