
def draw_icon_term(bmp, pal):
    #print(f"Icon Len: {len(bmp)}")
    number_of_icons = len(bmp)//128
    r8 = []
    g8 = []
    b8 = []
    if(len(pal) != 32):
        return -1
    if(number_of_icons > 3):
        return -1
    for i in range (0,32,2):
        rgb555 = pal[i] + (pal[i+1] << 8) #Lowbyte + highbyte << 8
        r8.append((((rgb555 & 31) * 527) + 23) >> 6)
        g8.append(((((rgb555 >> 5) & 31) * 527) + 23) >> 6)
        b8.append(((((rgb555 >> 10) & 31) * 527) + 23) >> 6)
        #print(len(r8))
    for i in range(16): # for every row
        #if(not (i % 8) and i != 0):
        #    print('')
        offset = 0
        for c in range(number_of_icons * 8):
            if(not (c % 8) and c != 0): # Print a new space char after each sliver
                offset += 128
                print('\033[0m ', end='') 
            pixel1 = bmp[(c % 8) + offset + i*8] & 0xf
            pixel2 = (bmp[(c % 8) + offset + i*8] & 0xf0) >> 4
            print(f"\033[7m\033[38;2;{r8[pixel1]};{g8[pixel1]};{b8[pixel1]}m  ", end='')
            print(f"\033[7m\033[38;2;{r8[pixel2]};{g8[pixel2]};{b8[pixel2]}m  ", end='')
        print('')
    print("\033[0m") #Clears the color commands
    return 0


