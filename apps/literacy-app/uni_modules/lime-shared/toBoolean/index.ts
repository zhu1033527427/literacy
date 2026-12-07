// @ts-nocheck
// 函数重载，定义多个函数签名
// function toBoolean(value : any) : boolean;
// function toBoolean(value : string) : boolean;
// function toBoolean(value : number) : boolean;
// function toBoolean(value : boolean) : boolean;

export function toBoolean(value : any | null) : value is NonNullable<typeof value> {
	return !!value//value !== null && value !== undefined;
}
