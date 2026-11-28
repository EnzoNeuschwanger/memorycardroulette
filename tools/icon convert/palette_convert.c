#include <stdio.h>
#include <stdlib.h>

/* 
 * Produces RGB555 color data from an RGB888 Palette from GIMP 
 * Also prints to the stdio for easier copy and pasting into
 * JS or C programs.
 */

int main(int argc, char *argv[]){
	if(argc < 2 || argc > 2){
		printf("Error! I only take in 1 argument\n");
		return 0;
	}
	FILE *file;
	int length;
	file = fopen(argv[1], "rb");
	if(file == NULL){
		printf("I can't open this file: \"%s\"\n", argv[1]);
		return 0;
	}
	fseek(file, 0, SEEK_END);
	length = ftell(file);
	fseek(file, 0, SEEK_SET);
	unsigned char *data = (unsigned char*)malloc(length);
	fread(data, 1, length, file);
	fclose(file);

	for(int i = 0; i < length; i+=3){
		short color = 0;
		//Blue
		color = (data[i+2] * 31 / 255) << 10;

		//Green
		color += (data[i+1] * 31 / 255) << 5;

		//Red
		color += (data[i] * 31 / 255);

		printf("0x%x,", color);
	}


	printf("\n");
	return 0;
}
