export interface PushToKindleChapter {
  title : string;
  html : string;
}

export interface PushToKindlePayload {
  to : string;
  title : string;
  chapters : PushToKindleChapter[];
  /** 封面 Base64（Data URI 或纯 Base64 均可，云函数会清洗） */
  cover ?: string;
}

export const pushToKindle = async (payload : PushToKindlePayload) => {
  const res = await uniCloud.callFunction({
    name: 'pushToKindle',
    data: {
      to: payload.to,
      title: payload.title,
      chapters: payload.chapters,
      cover: payload.cover || '',
    },
  });
  // 把云函数真正的返回值抽出来
  return res.result;
};