// ===== 工具函数：持久化图片（只在退出时调用） =====
export function saveImageToPersistent(tempFilePath : string) : Promise<string> {
  return new Promise((resolve, reject) => {
    const fs = uni.getFileSystemManager();
    fs.saveFile({
      tempFilePath,
      success: (res) => resolve(res.savedFilePath),
      fail: (err) => {
        console.warn("saveFile失败", err);
        reject(err);
      }
    });
  });
}