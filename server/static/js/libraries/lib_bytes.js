/* Lib Bytes 
 * Functions for working with bits and bytes
 * Written by Enzo Neuschwanger for Memory Card Roulette
 */


//U16toU8 is a custom method that will return a Uint8Array based off the Uint16Array
Uint16Array.prototype.U16toU8 = function(){
	function decompose(element, index, array){
		u8_list.push(element & 0xff, ((element >> 8) & 0xff));
	}
	var u8_list = [];
	this.forEach(decompose);
	return new Uint8Array(u8_list);
}

//U8toU16 is a custom method that will return a Uint16Array based off the Uint8Array
Uint8Array.prototype.U8toU16 = function(){
	function decompose(element, index, array){
		if(!(index % 2)){
			u16_list.push(element & 0xff);
		}else{
			u16_list.push(u16_list.pop() | (element << 8));
		}
	}
	var u16_list = [];
	this.forEach(decompose);
	return new Uint16Array(u16_list);
}

