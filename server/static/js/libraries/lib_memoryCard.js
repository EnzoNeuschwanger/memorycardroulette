/*
 * Lib memoryCard 
 *
 * Library for handling PSX memory cards
 * Written by Enzo Neuschwanger for Memory Card Roulette
 */

//memcard object, for holding data required for submission
function memcard(){
	this.files = [];
	this.append = function(icon){
		this.files.push(icon);
	}
}

//giveMcOffset gives an offset that points to the "MC" header that all PSX memory cards have
function giveMcOffset(mc){
	//Raw MC Files
	if(mc[0] == 0x4d && mc[1] == 0x43)
		return 0;
	
	//PSP MC Files
	if(mc[0]==0x00 && mc[1]==0x50 && mc[2]==0x4d && mc[3]==0x56)
		return 0x80;

	//DexDrive MC Files
	if(mc[0]==0x31 && mc[1]==0x32 && mc[2]==0x33 && mc[3]==0x2d)
		return 0xf40;

	//Unknown type
	return -1;
}
