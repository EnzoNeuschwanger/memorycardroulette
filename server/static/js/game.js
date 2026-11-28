/*
 * Game.js
 *
 * The game code and logic for Memory Card Roulette
 * Written by Enzo Neuschwwanger
 */

//Play button assets
var play_button = new Uint8Array([0x0, 0x10, 0x21, 0x22, 0x22, 0x12, 0x1, 0x0, 0x0, 0x21, 0x42, 0x44, 0x44, 0x24, 0x12, 0x0, 0x10, 0x42, 0x44, 0x44, 0x44, 0x66, 0x24, 0x1, 0x21, 0x44, 0x44, 0x44, 0x44, 0x44, 0x46, 0x12, 0x21, 0x44, 0x44, 0x46, 0x44, 0x44, 0x64, 0x12, 0x32, 0x44, 0x44, 0x56, 0x44, 0x44, 0x64, 0x24, 0x32, 0x44, 0x44, 0x66, 0x45, 0x44, 0x44, 0x24, 0x32, 0x44, 0x44, 0x66, 0x56, 0x44, 0x44, 0x24, 0x32, 0x44, 0x44, 0x66, 0x66, 0x46, 0x44, 0x24, 0x32, 0x44, 0x44, 0x66, 0x66, 0x44, 0x44, 0x24, 0x32, 0x43, 0x44, 0x66, 0x46, 0x44, 0x44, 0x24, 0x21, 0x43, 0x44, 0x66, 0x44, 0x44, 0x44, 0x12, 0x21, 0x43, 0x44, 0x46, 0x44, 0x44, 0x44, 0x12, 0x10, 0x32, 0x43, 0x44, 0x44, 0x34, 0x23, 0x1, 0x0, 0x21, 0x32, 0x33, 0x33, 0x23, 0x12, 0x0, 0x0, 0x10, 0x21, 0x22, 0x22, 0x12, 0x1, 0x0]);

var play_button_pal = new Uint16Array([0x3401,0x4001,0x183,0xa60,0x2a5,0x7fda,0x7fff, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000, 0x0000]); 


//The Game's "little" Anonymous Function
(function(){

//These Variables control the screen, which is where icons are drawn too
	var screen_dom = document.getElementById("screen");
	var screen_context = document.getElementById("screen").getContext("2d");
	screen_dom.classList.add('clickable');

//Gameover zingers
	good_gameover_messages = ["Excelent. Age hasn't slowed you down one bit.", "I got everything on camera! You're the greatest!", 
		"Very good!", "Well done!", "Sweet!", "Awesome!", "A winner is you!"];
	mid_gameover_messages = ["Theres some room to do better.", "Pretty good.", "Not bad."];
	bad_gameover_messages = ["...", "Well, there's always next time.", "There's nowhere to go but up!"];


//Game Global Variables
	var icon_list = [];
	var segments = []; //0 = top, 3 = bottom 
	var correct_sheet = [0, 0, 0, 0];
	var score = 0.0;

//Game Buttons
var submit_button = document.getElementById('submit_b');
var clear_button = document.getElementById('clear_b');
var pause_button = document.getElementById('pause_b');

var game_over_dialog = document.getElementById('game_over_dialog'); 

//Interval timers
	var ani_interval = 0;

// For drag and drops and clear board
	var swap_html_objs = function(src1, src2){
		//What's replacing drop
		var src1_dupe = src1.cloneNode(true);
		src1_dupe.className = src2.classList[0] + ' ' + src1.classList[1]; //Class; Whatami Mystatus
		src1_dupe.ondragstart = src1.ondragstart;
		src1_dupe.ondrop = src1.ondrop;
		src1_dupe.ondragover = src1.ondragover;
	
		//What's replacing drag
		var src2_dupe = src2.cloneNode(true);
		src2_dupe.className = src1.classList[0] + ' ' + src2.classList[1];
		src2_dupe.ondragstart = src2.ondragstart;
		src2_dupe.ondrop = src2.ondrop;
		src2_dupe.ondragover = src2.ondragover;
	
		//Swap the two
		src1.replaceWith(src2_dupe);
		src2.replaceWith(src1_dupe);

		//Check if this swap fills all the ranks
		if(document.getElementsByClassName("guess filled").length < 4){
			submit_button.disabled = true;
			submit_button.classList.remove('b_enabled');
			submit_button.classList.add('b_disabled');
		}else{
			submit_button.disabled = false;
			submit_button.classList.remove('b_disabled');
			submit_button.classList.add('b_enabled');

		}

	}

//Drag and Drop functions
	var dragstartHandler = function(ev){
		//Get the ID of the object being dragged
  		ev.dataTransfer.setData("text/plain", ev.target.id);
	}

	var dragoverHandler = function(ev){
		ev.preventDefault();
	}

	var dropHandler = function(ev) {
		ev.preventDefault();

		//If the Thing being dragged here is not text, then stop
		if(ev.dataTransfer.types[0] != "text/plain"){
			return;
		}

		//Item being dragged
		var drag = document.getElementById(ev.dataTransfer.getData("text"));
		//Thing that's item is being dropped on
		var drop = ev.target;

		//Swap em
		swap_html_objs(drag, drop);
	}

	var disable_dragging = function(){
		var draggables = document.getElementsByClassName('filled');
		for(var i = 0; i < draggables.length; i++){
			draggables[i].draggable = false;
			draggables[i].ondragstart = '';
		}
	}

//Ending animation
	var ending_interval = 0;
	var ending = function(i){
		if(i >= correct_sheet.length){
			submit_button.classList.remove('b_disabled');
			submit_button.classList.add('b_enabled');
			submit_button.lastChild.nodeValue = 'Show Results'
			game_over_dialog.showModal();
			return;
		}
		var el = document.getElementsByClassName("guess filled")[i];
		switch(correct_sheet[i]){
			case 0:
				el.classList.add('incorrect');
				break;
			case 1:
				el.classList.add('semicorrect');
				break;
			case 2:
				el.classList.add('correct');
				break;
		}
		setTimeout(ending, 500, i+1);
	}

//Game functions
	var show_gameover = function(){
		game_over_dialog.showModal();
	}
	
	var submit = function(){
		//Disabling things so you can't mess it up
		disable_dragging();
		clear_button.classList.remove('b_enabled');
		clear_button.classList.add('b_disabled');
		clear_button.onclick = '';

		submit_button.classList.remove('b_enabled');
		submit_button.classList.add('b_disabled');
		submit_button.onclick = show_gameover;

		var slots = document.getElementsByClassName("guess filled")
		if(slots.length < 4){
			alert((4 - slots.length) + ' slot(s), are not filled. Please fill them and try again.');
			return;
		}
		//Scoring 
		for(var i = 0; i < slots.length; i++){
			window.console.log(Number(slots[i].id) - 1);
			for(var j = 0; j < segments.length; j++){
				if(segments[j] == (Number(slots[i].id) - 1)){
					score += 0.5;
					correct_sheet[i] = 1;
					if(i == j){
						score += 0.5;
						correct_sheet[i] = 2;
					}

				}
			}
		}
		window.console.log('Your score is: ' + score + '/4');
		//Setup the gameover window

		//Set up score and little blurb
		document.getElementById("score").innerHTML = score + "/4";
		var gameover_message = document.getElementById("gameover_blurb");
		if(score == 4){
			gameover_message.innerHTML = good_gameover_messages[0]; 
		}else if(score > 0){
			gameover_message.innerHTML = mid_gameover_messages[0]; 
		}else{
			gameover_message.innerHTML = bad_gameover_messages[0]; 
		}

		//Set up the entries on the side
		var gameover_entires = document.getElementById("gameover_entries").firstElementChild;
		for(var i = 0; i < segments.length; i++){		
			var canvas = gameover_entries.children[i].firstElementChild;
			var name = canvas.nextElementSibling;
			var id = name.nextElementSibling;

			name.innerHTML = icon_list[segments[i]].name;
			id.innerHTML = 'SLUS-' + icon_list[segments[i]].id.slice(7)
			canvas.getContext("2d").clearRect(0, 0, 32, 32);
			icon_list[segments[i]].draw( canvas.getContext("2d"), 2, 0, 0, 0);
			add_icon_to_redraw(icon_list[segments[i]], canvas.getContext("2d"), 2, 0, 0, 0);
		}

		//Play the ending animation
		setTimeout(ending, 500, 0);

	}

	var clear_board = function(){
		var free_space = document.getElementsByClassName("choice empty");
		var guesses = document.getElementsByClassName("guess filled");
		//Nothing to clear
		if(free_space.length == 0 && guesses.length == 0){
			return;
		}

		var leng = guesses.length;
		for(var i = 0; i < leng; i++){
			swap_html_objs(free_space[0], guesses[0]);
		}
	}


//Setting up dragging and buttons
	var setup_buttons_n_draggables = function(){
	//Drag and drop thingys
		//Setting up drop spaces
		for(var i = 0; i < document.getElementsByClassName("guess empty").length; i++){
			document.getElementsByClassName("guess empty")[i].ondrop = dropHandler;
			document.getElementsByClassName("guess empty")[i].ondragover = dragoverHandler;
		}
		//Setting up drag spaces
		for(var i = 0; i < document.getElementsByClassName("choice filled").length; i++){
			document.getElementsByClassName("choice filled")[i].ondragstart = dragstartHandler;
			//document.getElementsByClassName("choice filled")[i].ondrop = dropHandler;
			//document.getElementsByClassName("choice filled")[i].ondragover = dragoverHandler;
			document.getElementsByClassName("choice filled")[i].draggable = true;
		}
		
	//Setting Up Buttons
	
		//Clear Button
		clear_button.classList.remove('b_disabled');
		clear_button.classList.add('b_enabled');
		clear_button.onclick = clear_board;

		//Submit Button
		submit_button.onclick = submit;
		submit_button.disabled = true;
		submit_button.lastChild.nodeValue = 'Submit'

		//Pause Animation Button
		pause_button.classList.remove('b_disabled');
		pause_button.classList.add('b_enabled');
		if(start_animating == false){
			pause_button.lastChild.nodeValue = 'Play Animations';
		}else{
			pause_button.lastChild.nodeValue = 'Pause Animations';
		}
		pause_button.onclick = function(){
			if(icons_animating == true){
				pause_animations();
				pause_button.lastChild.nodeValue = 'Play Animations';

			}else{
				run_animations();
				pause_button.lastChild.nodeValue = 'Pause Animations';
			}
		}


	}

//Opening Animation interval
	var segment_y_offsets = [0, 160, 320, 480];
	var opening_animation = function(icon, segment, time){
		if(time > 2000){ //If 2 seconds have passed of this animation
			//Set the Segment to the correct random one
			//window.console.log(160 + segment_y_offsets[segment])
			screen_context.clearRect(0, segment_y_offsets[segment], 640, 160 + segment_y_offsets[segment]);
			//draw_icon(screen_context, icon_list[segments[segment]].frame1, icon_list[segments[segment]].palette, 40, segment+1, 0, segment_y_offsets[segment]);
			icon_list[segments[segment]].draw(screen_context, 40, segment+1, 1, 0, segment_y_offsets[segment]);
			//Add it to the redraw context
			add_icon_to_redraw(icon_list[segments[segment]], screen_context, 40, segment+1, 0, segment_y_offsets[segment])
			//Move onto next segment
			ani_interval = setTimeout(opening_animation, 33, Math.floor(Math.random() * (icon_list.length-1)), segment+1, 0);
			return;
		}
		if(segment > 3){ //If we've finished all segments, than stop and finish gamesetup
			setup_buttons_n_draggables();
			if(start_animating){ //Start animating if default on
				run_animations(); 
			}
			return;
		}
		//Clear then draw
		screen_context.clearRect(0, segment_y_offsets[segment], 640, 160 + segment_y_offsets[segment]);
		icon_list[icon].draw(screen_context, 40, segment+1, 1, 0, segment_y_offsets[segment]);
		//window.console.debug("Opening Ani: " + segment + ',' + icon + ',' + icon_list.length);
		if((icon+1) >= icon_list.length){
			ani_interval = setTimeout(opening_animation, 33, (0), segment, time + 33);
		}else{
			ani_interval = setTimeout(opening_animation, 33, (icon + 1), segment, time + 33);
		}
		//window.console.log(interval);
		//window.console.log(ani_interval);
	}


//HTML Helper Functions
	
	//This creates HTML for the dragable games
	var create_game_html = function(game_title, id){
		return '<p class="region">NTSC | U/C</p><p>' + game_title + '</p><p class=game_id>' + id + '</p>'
	}




//Actual game functions
	start_game = async function(){
		//draw_icon(screen_context, play_button, play_button_pal, 40, 0, 0, 0);
		window.console.log('Starting Game Now!');

		//Reset Global variables
		score = 0.0;
		correct_sheet = [0, 0, 0, 0];

		//Reset Icon animations
		icon_redraw_clear();

		//Reset the ranked slots
		for(var i = 1; i <= 4; i++){
			var slot = document.getElementById('slot' + i);
			window.console.log(slot);
			slot.replaceChild(document.createElement('div'), slot.lastChild);
			slot.lastChild.className = 'guess empty';
		}

		//Reset submit button
		submit_button.onclick = submit;
		submit_button.disabled = true;
		submit_button.lastChild.nodeValue = 'Submit'
		submit_button.classList.remove('b_enabled');
		submit_button.classList.add('b_disabled');

		//Get some icons
		var response = await fetch('/get-random', {
			method: "POST",
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
			},
			body: new URLSearchParams({num: '8'}),
		});
		
		var json = await response.json();
		window.console.log('JSON Status: ' + json['status']);
	
		if(json['status'] == "TOO_MANY_REQUESTS"){
			window.console.error("There are not enough icons to satisfy the game's request!");
			alert("The server does not have enough icons to play the game. Please upload some and then try again later.");
			return 0;
		}

		if(json['status'] != "OK"){
			window.console.error("Error: " + json['status']);
			alert("Error: " + json['status']);
			return 0;
		}


//Ok so now we know the Game can start correctly, lets actually start

		//Clear the screen's DOM of most properties
		screen_dom.onclick = '';
		screen_dom.classList.remove('clickable');
		document.getElementById("screen").title = '';

//Setting up the game state
	
		//Setting the list object for the games
		icon_list = [];
		for(var i = 0; i < 8; i++){
			var frames = 1;
			if(json['icon' + i]['frame3'] != "None"){
				frames += 1;
			}
			if(json['icon' + i]['frame2'] != "None"){
				frames += 1;
			}

			icon_list.push(new icon(Uint8Array.fromBase64(json['icon' + i]['frame1']),
				Uint8Array.fromBase64(json['icon' + i]['frame2']),
				Uint8Array.fromBase64(json['icon' + i]['frame3']),
				Uint8Array.fromBase64(json['icon' + i]['palette']).U8toU16(),
				frames, json['icon' + i]['id'], 
				json['icon' + i]['name']
			));
		}

		//Preforing a Randomize on them
		for(var i = icon_list.length - 1; i > 0; i--){
			//window.console.log(i);
			var j = Math.floor(Math.random() * (i + 1));
			var temp = icon_list[i];
			icon_list[i] = icon_list[j];
			icon_list[j] = temp;
		}

		//Choose which games are what segment
		segments = [];
		for(var i = 0; i < 4; i++){
			var random_game = 0; 
			var truely_unique = false;
			while(!truely_unique){
				//Get a segment
				random_game = Math.floor(Math.random() * (icon_list.length-1));
				//Test if the game is Truely Unique from all other segments
				truely_unique = true;
				for(var x = 0; x < segments.length; x++){
					if(segments[x] == random_game){ //If not then regen
						truely_unique = false;
						break;
					}
				}
			}
			segments.push(random_game);

		}

		window.console.log(icon_list);
		window.console.log(segments);

		//Clearing the Play Button Icon
		screen_context.clearRect(0, 0, 640, 640);

		//Creating the games for the choice palette
		{	
			var items_array = document.getElementById("choice_palette").children;
			for(var i = 0; i < items_array.length; i++){
				items_array[i].className = "choice filled";
				items_array[i].id = i+1;
				items_array[i].innerHTML = create_game_html(icon_list[i].name, 
					'SLUS-' + icon_list[i].id.slice(7));
			}
		}
		
		ani_interval = setTimeout(opening_animation, 33, Math.floor(Math.random() * (icon_list.length-1)), 0, 0);

		//Set the Rankings to be drop spaces
		/*for(var i = 0; i < document.getElementsByClassName("guess empty").length; i++){
			document.getElementsByClassName("guess empty")[i].ondrop = dropHandler;
			document.getElementsByClassName("guess empty")[i].ondragover = dragoverHandler;
		}*/

	}
}
)();

//Setup so you can actually start the game
draw_icon(document.getElementById("screen").getContext("2d"), play_button, play_button_pal, 40, 0, 0, 0);
document.getElementById("screen").onclick = start_game;
document.getElementById("screen").title = "Click to Play!";

//Close Dialog setup
document.getElementById('close_b').onclick = function(){
	game_over_dialog.close();
}

document.getElementById('play_b').onclick = function(){
	game_over_dialog.close();
	start_game();
}


/* Settings! */

//The settings functions are seperate enough from the main gameplay that its down here


var settings_button = document.getElementById('settings_b');
var settings_dialog = document.getElementById('settings_dialog');
var sample_canvas = document.getElementById('test_image').getContext('2d');

settings_button.onclick = function(){
	add_icon_to_redraw(sample_icon, sample_canvas, 10, 0, 0, 0);
	icon_redraw();
	settings_dialog.showModal();
}


//The actual settings button

//Close button
var close_settings = document.getElementById('close_settings_b');
close_settings.onclick = function(){
	settings_dialog.close();
	remove_id(sample_icon.id);
}

//Transparency
var toggle_transparency = document.getElementById('transparency_set_b');
if(transparency == true){
	toggle_transparency.classList.add('toggle_on');
}else{
	toggle_transparency.classList.remove('toggle_on');
}

toggle_transparency.onclick = function(){
	if(transparency == true){
		toggle_transparency.classList.remove('toggle_on');
		transparency = false;
		setCookie('transparency', false);
	}else{
		toggle_transparency.classList.add('toggle_on');
		transparency = true;
		setCookie('transparency', true);
	}
	icon_redraw();
}

//Animation start default
var toggle_animations_on_off = document.getElementById('ani_default_b');
if(start_animating == true){
	toggle_animations_on_off.classList.add('toggle_on');
}else{
	toggle_animations_on_off.classList.remove('toggle_on');
}

toggle_animations_on_off.onclick = function(){
	if(start_animating == true){
		toggle_animations_on_off.classList.remove('toggle_on');
		start_animating = false;
		setCookie('start_animating', false);

	}else{
		toggle_animations_on_off.classList.add('toggle_on');
		start_animating = true;
		setCookie('start_animating', true);

	}
}

//Clear Cookies
var clearCookies_b = document.getElementById('clear_cookies_b');
clearCookies_b.onclick = function(){
	if(confirm("Are you sure you want to delete all cookie?\nYou will be redirected and gamestate will be lost")){
		clearAllCookies();
		alert("Cookies have been deleted!");
	}
}
