export const test = async (time, result) => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      resolve(result); //测试数据
    }, time);
  });
};