// @ts-nocheck
import {isNumber} from '../isNumber';

/**
 * 乘法函数，用于处理浮点数乘法并保持精度。
 * @param {number} num1 - 第一个乘数。
 * @param {number} num2 - 第二个乘数。
 * @returns {number} 乘法运算的结果，保留正确的精度。
 */
export function floatMul(num1 : number, num2 : number) : number {
	if (!(isNumber(num1) || isNumber(num2))) {
		console.warn('Please pass in the number type');
		return NaN;
	}
	let m = 0;
	let	s1:string = `${num1}`// num1.toString(),
	let	s2:string = `${num2}`//.toString();
	
	try {
		m += s1.split('.')[1].length;
	} catch (error) { }
	try {
		m += s2.split('.')[1].length;
	} catch (error) { }
	
	return Number(s1.replace('.', '')) * Number(s2.replace('.', '')) / Math.pow(10, m);
}
