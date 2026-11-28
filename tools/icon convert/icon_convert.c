
/* Icon convert written by ChatGPT, with modifications */

#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>

int main(int argc, char *argv[])
{
    FILE *input;
    FILE *output;

    int width, height;
    size_t num_pixels;
    uint8_t *src;
    uint8_t *dst;

    if (argc != 5) {
        printf("Usage: %s input.raw output.raw width height\n", argv[0]);
        return 1;
    }

    width  = atoi(argv[3]);
    height = atoi(argv[4]);

    if (width <= 0 || height <= 0) {
        printf("Invalid image dimensions.\n");
        return 1;
    }

    num_pixels = (size_t)width * height;

    /* Open input file */
    input = fopen(argv[1], "rb");
    if (!input) {
        perror("Cannot open input file");
        return 1;
    }

    /* Allocate buffers */
    src = malloc(num_pixels);
    dst = calloc((num_pixels + 1) / 2, 1);

    if (!src || !dst) {
        printf("Memory allocation failed.\n");
        fclose(input);
        free(src);
        free(dst);
        return 1;
    }

    /* Read 8bpp image */
    if (fread(src, 1, num_pixels, input) != num_pixels) {
        printf("Error reading input image.\n");
        fclose(input);
        free(src);
        free(dst);
        return 1;
    }

    fclose(input);

    /* Convert 8bpp to 4bpp */
    for (size_t i = 0; i < num_pixels; i += 2) {

        uint8_t pixel1 = src[i] & 0x0f;
        uint8_t pixel2 = 0;

        if (i + 1 < num_pixels) {
            pixel2 = src[i + 1] & 0x0f;
        }

        /* Pack two pixels into one byte */
        dst[i / 2] = (pixel1 << 4) | pixel2;
    }

    /* Write 4bpp image */
    output = fopen(argv[2], "wb");
    if (!output) {
        perror("Cannot open output file");
        free(src);
        free(dst);
        return 1;
    }

    size_t output_size = (num_pixels + 1) / 2;

    if (fwrite(dst, 1, output_size, output) != output_size) {
        printf("Error writing output image.\n");
        fclose(output);
        free(src);
        free(dst);
        return 1;
    }

    fclose(output);

    free(src);
    free(dst);

    printf("Conversion successful!\n");
    printf("Input:  %d x %d (8bpp)\n", width, height);
    printf("Output: %d x %d (4bpp)\n", width, height);
    printf("Output size: %zu bytes\n", output_size);

    return 0;
}

