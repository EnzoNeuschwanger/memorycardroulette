/*
 * Lib_icon
 *
 * Library for handling 16x16 indexed RGB555 icons
 * Written by Enzo Neuschwanger for Memory Card Roulette
 */

/* Global Flags */
var transparency = true;	//Enables transparency (USER CONTROLLED)
var start_animating = true;	//Enables if animation start upon game start (USER CONTROLLED)
var icons_animating =  false;	//Tells animations to keep playing or stop playing

/* Global Vars */
var icons_to_redraw = [];     //List that stores every icon_redraw_context that needs to be redrawn when settings change
var icons_2f_animate = [];    //List that stores icon_redraw_contexts with 2 frames of animation
var icons_3f_animate = [];    //List that stores icon_redraw_contexts with 3 frames of animation
var ico_animate_interval = 0; //Stores the ID for when runAnimation() calls requestAnimationFrame()

/*Draws an icon onto a given context, with supplied bitmap, palette and scale factor applied
 * This is mainly used for drawing icons integrated in code as arrays rather then drawing icon objects,
 * although this can be used to draw icon objects if everythings pointed correctly.
 */
function draw_icon(ctx, icon, palette, scale, segment, x = 0, y = 0){
	/*Function creates color data for use with fillStyle*/
	function rgb(r, g, b){
		return "rgb("+r+','+g+','+b+')';
	}
	//Convert Palette to RGB 888
	var r8 = new Uint8Array(17);
	var g8 = new Uint8Array(17);
	var b8 = new Uint8Array(17);
	for(var i = 0; i < 16; i++){
		//a8[i] = (palette[i] & 0x8000) && 1
		r8[i] =	(((palette[i] & 31) * 527) + 23) >> 6;
		g8[i] = ((((palette[i] >> 05) & 31) * 527) + 23) >> 6;
		b8[i] = ((((palette[i] >> 10) & 31) * 527) + 23) >> 6;
		//window.console.debug("draw_icon:" + r8[i] + ',' + g8[i] + ',' + b8[i]);

	}
	//Draw Icon
	var l = 0;
	
	//start_point
	var start_point = [0, 0, 32, 64, 96]
	//end_point
	var end_point = [128, 32, 64, 96, 128]

	for(var i = start_point[segment]; i < end_point[segment]; i++){
		if(!(i%8) && (i != start_point[segment])){
			l+=scale;
		}
		var pixel1 = icon[i] & 0x0F;
		var pixel2 = (icon[i] & 0xF0) >> 4;
		//window.console.debug("draw_icon: Pixel(" + pixel1 + ',' + pixel2 + ')');
		//Pixel 1
		if((palette[pixel1] || !transparency)){
		ctx.fillStyle = rgb(r8[pixel1],g8[pixel1],b8[pixel1]);
		ctx.fillRect(x + (0+((i%8)*2))*scale,y+l, scale,scale);
		}
		//Pixel 2
		if((palette[pixel2] || !transparency)){
		ctx.fillStyle = rgb(r8[pixel2],g8[pixel2],b8[pixel2]);
		ctx.fillRect(x + (1+((i%8)*2))*scale,y+l, scale,scale);	
		}
	}
	return;
}


/*The all powerful Icon Object*/
function icon(frame1, frame2, frame3, pal, fps, ident, name, shift_jis_name = ''){
	//Attributes
	this.frame1 = frame1;
	this.frame2 = frame2;
	this.frame3 = frame3;
	this.palette = pal;
	this.frames = fps;
	this.id = ident;
	this.name = name;
	this.shift_jis_name = shift_jis_name;
	this.stat = 'OK'

	//Cmp checks if this icon is the same as another icon, used for submission
	this.cmp = function(other){
		//Check Framerate is same
		if(this.frames != other.frames){
			return false;
		}

		//Check if Color Palette is the same
		for(var i=0; i<16; i++){
			if(this.palette[i] != other.palette[i]){
				return false;
			}
		}

		//Compares frames to see if they are the same
		for(var i = 0; i < (16*8); i++){
			//window.console.log('frame1: ' + i + ',' + this.frame1[i] + ',' + other.frame1[i]);
			if(this.frame1[i] != other.frame1[i]){
				return false;
			}
		}

		//window.console.log('I am equal!');

		//If all else is true sofar, then they are the same icon
		return true;
	}
	//Draw is a helper function that calls draw_icon for you
	this.draw = function(ctx, scale, segment, frame=1, x=0, y=0){
		//Get the frame requested to be drawn
		var bmp = this.frame1;
		if(frame > this.frames){
			window.console.error("Frame " + frame + ' does not exist on ' + this.name);
			return;
		}
		if(frame == 2){
			bmp = this.frame2;
		}else if(frame == 3){
			bmp = this.frame3;
		}
		//Draw the icon
		draw_icon(ctx, bmp, this.palette, scale, segment, x, y);
	}

}

/* Animation and Redrawing */

/* Icon_redraw_context objects are designed for updating icons
 * either for animation or when settings changed. they include
 * an icon, a drawing context, scale, segments, and positioning
 *
 * These types of objects are added to the arrays: 
 * icons_to_redraw, icons_2f_animate and icons_3f_animate
 */
function icon_redraw_context(icon, ctx, scale, segment, x, y){
	this.icon = icon;
	this.ctx = ctx;
	this.scale = scale;
	this.segment = segment;
	this.x = x;
	this.y = y;
	this.lenx = scale*16;
	//Calculate the vertical size
	if(segment){	
		this.leny = (scale*16)/4;
	}else{
		this.leny = scale*16;
	}
	
	//Clears the icon space first then redraws based off the params of the object
	this.redraw = function(frame=1){
		this.ctx.clearRect(this.x, this.y, this.lenx, this.leny);
		this.icon.draw(this.ctx, this.scale, this.segment, frame, this.x, this.y)
	}
}

//Goes through icons_to_redraw and redraws everything 
function icon_redraw(){
	for(var i = 0; i < icons_to_redraw.length; i++){
		icons_to_redraw[i].redraw();
	}	
}

//Animation timings
var frame_were_on_3 = 1;
var frame_were_on_2 = 1;

//Animate_frames runs every frame and update frames as need.
function animate_frames(timestamp){
	//Quit if animation has stopped
	if(icons_animating == false){
		return;
	}
	//If the previous_frame timestamp hasn't been set already then set it
	if(!previous_frame){
		previous_frame = timestamp;
	}
	//If 200 milliseconds has elapsed since previous_frame
	if(timestamp >= (previous_frame + (1000/5))){
		//then update frames
		previous_frame = timestamp;
		for(var i = 0; i < icons_3f_animate.length; i++){
			icons_3f_animate[i].redraw(frame_were_on_3);
		}
		for(var i = 0; i < icons_2f_animate.length; i++){
			icons_2f_animate[i].redraw(frame_were_on_2);
		}

		frame_were_on_3++;
		frame_were_on_2++;
		//If we've gone over frames 2 or 3, reset back to 1
		if(frame_were_on_3 > 3){
			frame_were_on_3 = 1;
		}
		if(frame_were_on_2 > 2){
			frame_were_on_2 = 1;
		}


	}
	//Restart the animation loop
	ico_animate_interval = requestAnimationFrame(animate_frames);
}
var previous_frame = 0;

//run_animations starts animations
function run_animations(){
	icons_animating = true;
	ico_animate_interval = requestAnimationFrame(animate_frames);
}

//pause_animations will stop animations without clearing icon_redraw array
function pause_animations(){
	icons_animating = false;
}

//icon_redraw_clear flushes out all icon_redraw_context objects from arrays and stops animations
function icon_redraw_clear(){
	icons_to_redraw = []
	icons_2f_animate = [];
	icons_3f_animate = [];
	icons_animating = false;
}

//add_icon_to_redraw creates an icon_redraw_context object and adds it to it's respective arrays
function add_icon_to_redraw(icon, ctx, scale, segment, x, y){
	ico = new icon_redraw_context(icon, ctx, scale, segment, x, y)
	icons_to_redraw.push(ico);
	
	//If icon has 3 frames add it to the 3 frame animation array
	if(icon.frames == 3){
		icons_3f_animate.push(ico);
		return;
	}
	//If icon has 2 frames add it to the 2 frame animaton array
	if(icon.frames == 2){
		icons_2f_animate.push(ico);
		return;
	}
}

//remove_id, removes an icon with a specific ID from it's respective arrays
function remove_id(id){
	//Go through the icons_to_redraw array first since everything is in there
	for(var i = 0; i < icons_to_redraw.length; i++){
		//window.console.log(icons_to_redraw[i].icon.id);
		//window.console.log(id);
		if(icons_to_redraw[i].icon.id == id){
			//If it has 3 frames go through the 3 frame array
			if(icons_to_redraw[i].icon.frames == 3){
				for(var j = 0; j < icons_3f_animate.length; j++){
					if(icons_3f_animate[j].icon.id == id){
						icons_3f_animate.splice(j, 1);
					}
				}
			//Else if it has 2 then go through that one
			}else if (icons_to_redraw[i].icon.frames == 2){
				for(var j = 0; j < icons_2f_animate.length; j++){
					if(icons_2f_animate[j].icon.id == id){
						icons_2f_animate.splice(j, 1);
					}

				}

			}
			icons_to_redraw.splice(i, 1);
			return 0
		}
	}
	return 1;
}

//Creates the sample icon object (this is used in the settings screen)
var sample_icon = new icon(
	new Uint8Array([0x11, 0x11, 0x11, 0x11, 0x11, 0x32, 0x11, 0x11, 0x11, 0x11, 0x33, 0x11, 0x21, 0x33, 0x13, 0x11, 0x11, 0x21, 0x33, 0x11, 0x32, 0x33, 0x13, 0x11, 0x31, 0x21, 0x13, 0x11, 0x32, 0x33, 0x11, 0x11, 0x32, 0x21, 0x33, 0x31, 0x33, 0x13, 0x11, 0x11, 0x32, 0x33, 0x3, 0x30, 0x33, 0x53, 0x35, 0x11, 0x32, 0x33, 0x0, 0x33, 0x33, 0x55, 0x33, 0x13, 0x32, 0x3, 0x30, 0x33, 0x55, 0x35, 0x33, 0x33, 0x32, 0x3, 0x55, 0x55, 0x55, 0x33, 0x33, 0x33, 0x61, 0x6, 0x33, 0x33, 0x33, 0x33, 0x33, 0x33, 0x77, 0x3, 0x88, 0x8, 0x88, 0x38, 0x63, 0x16, 0x77, 0x7, 0x80, 0x8, 0x80, 0x38, 0x77, 0x17, 0x77, 0x3, 0x88, 0x8, 0x88, 0x38, 0x73, 0x17, 0x71, 0x47, 0x77, 0x0, 0x77, 0x37, 0x77, 0x11, 0x11, 0x41, 0x77, 0x77, 0x7, 0x47, 0x11, 0x11, 0x11, 0x11, 0x74, 0x77, 0x70, 0x14, 0x11, 0x11]),
	new Uint8Array([0x11, 0x11, 0x11, 0x11, 0x11, 0x32, 0x11, 0x11, 0x11, 0x11, 0x33, 0x11, 0x21, 0x33, 0x13, 0x11, 0x11, 0x21, 0x33, 0x11, 0x32, 0x33, 0x13, 0x11, 0x31, 0x21, 0x13, 0x11, 0x32, 0x33, 0x11, 0x11, 0x32, 0x21, 0x33, 0x31, 0x33, 0x13, 0x11, 0x11, 0x32, 0x33, 0x3, 0x30, 0x33, 0x53, 0x35, 0x11, 0x32, 0x33, 0x0, 0x33, 0x33, 0x55, 0x33, 0x13, 0x32, 0x3, 0x30, 0x33, 0x55, 0x35, 0x33, 0x33, 0x32, 0x3, 0x55, 0x55, 0x55, 0x33, 0x33, 0x33, 0x61, 0x6, 0x33, 0x33, 0x33, 0x33, 0x33, 0x33, 0x77, 0x3, 0x88, 0x8, 0x88, 0x38, 0x63, 0x16, 0x77, 0x7, 0x8, 0x8, 0x8, 0x38, 0x77, 0x17, 0x77, 0x3, 0x88, 0x8, 0x88, 0x38, 0x73, 0x17, 0x71, 0x47, 0x77, 0x0, 0x77, 0x37, 0x77, 0x11, 0x11, 0x41, 0x77, 0x77, 0x7, 0x47, 0x11, 0x11, 0x11, 0x11, 0x74, 0x77, 0x70, 0x14, 0x11, 0x11]),
	new Uint8Array([0x11, 0x11, 0x11, 0x11, 0x11, 0x32, 0x11, 0x11, 0x11, 0x11, 0x33, 0x11, 0x21, 0x33, 0x13, 0x11, 0x11, 0x21, 0x33, 0x11, 0x32, 0x33, 0x13, 0x11, 0x31, 0x21, 0x13, 0x11, 0x32, 0x33, 0x11, 0x11, 0x32, 0x21, 0x33, 0x31, 0x33, 0x13, 0x11, 0x11, 0x32, 0x33, 0x3, 0x30, 0x33, 0x53, 0x35, 0x11, 0x32, 0x33, 0x0, 0x33, 0x33, 0x55, 0x33, 0x13, 0x32, 0x3, 0x30, 0x33, 0x55, 0x35, 0x33, 0x33, 0x32, 0x3, 0x55, 0x55, 0x55, 0x33, 0x33, 0x33, 0x61, 0x6, 0x33, 0x33, 0x33, 0x33, 0x33, 0x33, 0x77, 0x3, 0x88, 0x8, 0x88, 0x38, 0x63, 0x16, 0x77, 0x7, 0x88, 0x0, 0x88, 0x30, 0x77, 0x17, 0x77, 0x3, 0x88, 0x8, 0x88, 0x38, 0x73, 0x17, 0x71, 0x47, 0x77, 0x0, 0x77, 0x37, 0x77, 0x11, 0x11, 0x41, 0x77, 0x77, 0x7, 0x47, 0x11, 0x11, 0x11, 0x11, 0x74, 0x77, 0x70, 0x14, 0x11, 0x11]),
	new Uint16Array([0x01,0x0,0x34,0x1f,0x1f,0x39ff,0x5adf,0x5f3f,0x7fff]),
	3, 'notreal', 'Sample Icon', '');
