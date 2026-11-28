/*
 * Submit.js
 *
 * Handles the submission of Memory Cards
 * Written by Enzo Neuschwanger
 */

//HTML DOM objects
var memcard_button = document.getElementById('memcard_outsides'); //The actual outline of the memory card object
var file_input = document.getElementById('file_input_button');	  //The file input button that is hidden
var status_message = document.getElementById('status_messages');  //The label of the memory card where the icons/messages live
var button_inputs = document.getElementById('sub_buttons');	  //Div where submit and cancel buttons are placed

/* The very cool annoymous function */
(function(){
	
	//Status Codes
	var LOCAL_DUPLICATE = 'local_duplicate';
	var SERVER_DUPLICATE = 'preexisting_icon';
	var NEW_GAME = 'new_game'
	var NEW_ICON = 'new_icon';

	var status_messages = {
		'new_game': 'This game is not on the server',
		'new_icon': 'This icon is not on the server',
		'local_duplicate': 'This icon is a duplicate on this card',
		'preexisting_icon': 'This game is already on the server',
	}

	/* Global Variables */
	var target_mc = new memcard();
	var submission_map = [];


	/* Drag and drop functions */
	var dragoverHandler = function(ev){
		ev.preventDefault();
	}

	var dropHandler = function(ev){
		ev.preventDefault();
		if(ev.dataTransfer.types[0] != 'Files'){
			window.console.log('Thing dragged is not a file, ignoring');
			return;
		}
		upload(ev.dataTransfer.files);
	}


	/* HTML Junk */

	/* Parts of the icon list */
	var canvas_template = document.createElement('canvas');
	canvas_template.width = '32';
	canvas_template.height = '32';

	var text_input_template = document.createElement('input');
	text_input_template.type = "text";

	var checkbox_input_template = document.createElement('input');
	checkbox_input_template.type = "checkbox";

	/* Storage Divs */

	var game_div_template = document.createElement('div');
	game_div_template.className = 'game';

	var control_div_template = document.createElement('div');
	control_div_template.className = 'control';


	var status_div_template = document.createElement('div');
	status_div_template.className = 'status';

	var icon_object_div_template = document.createElement('div');
	icon_object_div_template.className = 'icon_object';

	/* refresh stop message */
	refresh_stop = function(){
		event.returnValue = "asdf";	
	}

	/* Submit and clear Functions */
	submit = async function(){
		
		
		//Create the json_object to be uploaded
		var json_object = {}
		var selected_counter = 0;
		for(var i=0; i < target_mc.files.length; i++){
			if(!submission_map[i]){ // If not selected, don't upload
				continue;	
			}
			
			if(target_mc.files[i].name == ''){
				alert("Error: One or more icon(s) do not have a name. Please write in a name and resubmit");
				return;
			}

			json_object['icon' + selected_counter] = {
				id: target_mc.files[i].id,
				name: target_mc.files[i].name,
				frames: target_mc.files[i].frames,
				frame1: target_mc.files[i].frame1.toBase64(),
				palette: target_mc.files[i].palette.U16toU8().toBase64(),
			};
			window.console.log(target_mc.files[i]);
			
			switch(target_mc.files[i].frames){
				case 3:
					json_object['icon' + selected_counter]['frame3'] = target_mc.files[i].frame3.toBase64();
					json_object['icon' + selected_counter]['frame2'] = target_mc.files[i].frame2.toBase64();
					break;

				case 2:
					json_object['icon' + selected_counter]['frame3'] = "None";
					json_object['icon' + selected_counter]['frame2'] = target_mc.files[i].frame2.toBase64();
					break;
				default:
					json_object['icon' + selected_counter]['frame3'] = "None"
					json_object['icon' + selected_counter]['frame2'] = "None"
					break;
			}

			window.console.log(json_object['icon' + selected_counter])

			selected_counter++;
		}

		//If no icons were selected
		if(selected_counter == 0){
			alert("You have no icons selected to Submit!");
			return;
		}
		
		/* Clear the beforerefresh warning*/
		window.onbeforeunload = '';

		//Upload the JSON
		var response = await fetch("/upload", {
				method: "POST",
				headers: {
					"Content-Type" : "application/json",
				},
				body: JSON.stringify(json_object),
		});
		window.console.log(response);
		if(!response.ok){
			throw new Error('Response status: ${response.status}');
		}
		response_json = await response.json();
		window.console.log(response_json);
		if(response_json['status'] == "ok"){
			window.location.href = '/submit-sucess';
		}else{
			window.location.href = '/submit-failure';
		}
	}

	reset = function(){
		/* Clear Target MC */
		target_mc = new memcard();

		status_message.innerHTML = 'Drag and drop, or click to upload a Memory Card';
		button_inputs.innerHTML = '';

		/* Setup memcard div */
		memcard_button.onclick = function(){file_input.click();};
		memcard_button.ondragover = dragoverHandler;
		memcard_button.ondrop = dropHandler;

		/* Setup the file upload box */
		file_input.onchange = function(ev){upload(ev.target.files);};

		/* Clear the beforerefresh warning*/
		window.onbeforeunload = '';
	}


	/* Buttons */
	var button_submit = document.createElement('button');
	button_submit.className = 'face_button button_circle';
	button_submit.title = 'Submit the selected icons';
	button_submit.innerHTML = '<img src="/static/buttons/transparent.png"></br>Submit';
	button_submit.onclick = submit;

	var button_cancel = document.createElement('button');
	button_cancel.className = 'face_button button_cross';
	button_cancel.title = 'Cancel the upload';
	button_cancel.innerHTML = '<img src="/static/buttons/transparent.png"></br>Cancel';
	button_cancel.onclick = reset;


	var make_mc_html_obj = function(i){
		//Create the inner most elements
		
		//Make the controls
		var canvas_field = canvas_template.cloneNode();
		canvas_field.id = 'canvas' + i;
		target_mc.files[i].draw(canvas_field.getContext('2d'), 2, 0)
		//Make it animate
		add_icon_to_redraw(target_mc.files[i], canvas_field.getContext('2d'), 2,
		0, 0, 0, 0);

		var text_field = text_input_template.cloneNode();
		text_field.placeholder = target_mc.files[i].shift_jis_name;
		text_field.changer = i;
		text_field.onchange = function(){
			target_mc.files[this.changer].name = this.value;
			window.console.log(target_mc.files[this.changer].name);
		}

		var status_div = status_div_template.cloneNode();

		window.console.log(target_mc.files[i].stat);
		status_div.innerHTML = status_messages[target_mc.files[i].stat];
		
		//Make Upload control

		var check_box_field = checkbox_input_template.cloneNode();
		check_box_field.checked = true;
		check_box_field.changer = i; 
		check_box_field.onchange = function(){
			submission_map[this.changer] = this.checked;
		};

		if(target_mc.files[i].stat != NEW_GAME && target_mc.files[i].stat != NEW_ICON){
			check_box_field.disabled = true;
			check_box_field.checked = false;
			text_field.disabled = true;
			submission_map[i] = false;
			status_div.classList.add('bad');
		}else{
			status_div.classList.add('ok');
		}

		//Make Game Div
		var game_div = game_div_template.cloneNode();
		game_div.appendChild(canvas_field);
		game_div.appendChild(text_field);
		game_div.appendChild(status_div);
		
		//Make Control Div

		var control_div = control_div_template.cloneNode();
		control_div.appendChild(check_box_field);

		//Put it all together now!
		var icon_object_div = icon_object_div_template.cloneNode();
		icon_object_div.appendChild(game_div);
		icon_object_div.appendChild(control_div);


		return icon_object_div;
	}


	var template_mc_html_object = '<div class="icon_object">' +
					'<div class="game">' +
						'<canvas id="canvas#" width="32" height="32"></canvas>' +
						'<input type="text" placeholder="Title Here"></input>' +
						'<div class="status">status</div>' +
					'</div>' +
					'<div class="control">' +
						'<input type="checkbox">' +
					'</div>'+
					'</div>';

/* Function for when you actually open a file */
	upload = async function(file_input){
		window.console.log(file_input);
		submission_map = [];
		if(file_input.length > 1){
			status_message.innerHTML = 'No File Selected';
			return 0;
		}
		var file = file_input[0];
		if (!file){
			window.console.error("Could not open this file for some reason!");
			alert("This file given could not be opened for somre reason");
			return;
		}

		var opened_file = new FileReader();
		
	/* Actually start working on the file here*/
		opened_file.onload = async function(){
			var viewer = new Uint8Array(this.result);   // For general accessing
			var offset = giveMcOffset(viewer);	    // Gives the Memory Card's type
			window.console.debug('Offset: ' + offset);

			if(offset < 0){
				status_message.innerHTML = 'File opened is not a valid Memory Card'
				return -1;
			}
			
			//Move us to the offset for actual accessing
			viewer = viewer.slice(offset, -1);

			//Sanity Checks
			if(viewer[0] != 0x4d || viewer[1] != 0x43){
				status_message.innerHTML = 'This memory card can not be parsed correctly';
				return;
			}
			window.console.log('Found "MC" header!');
			
			//Start preforing data operations on it
			target_mc = new memcard();  //Clear out the target_mc again
			for(var i = 1; i <= 15; i++){
				//Only worry about blocks that are begining and active.
				if(viewer[0x80*i] != 0x51)
					break;
				var ico_offset = (0x2000 * i);
				//Get each frame of the icon
				var frames = viewer[(0x2000*i) + 0x2] & 0x3; 
				var frame1 = null;
				var frame2 = null;
				var frame3 = null;
				
				//Grab all the frames
				switch(frames){
					case 0x3:
						frame3 = viewer.slice( (ico_offset + 0x100 + 0x80), 
							(ico_offset + 0x180 + 0x80));
						//No breaks since we want it to grab all the icons
					case 0x2:
						frame2 = viewer.slice( (ico_offset + 0x80 + 0x80), 
							(ico_offset + 0x100 + 0x80));
					case 0x1:
						frame1 = viewer.slice( (ico_offset + 0x80), 
							(ico_offset + 0x80 + 0x80));
				}
				//Get the palette
				var palette = viewer.slice((ico_offset+0x60), (ico_offset+0x80)).U8toU16();
				
				//Get the ShiftJIS name and ID
				var id = new TextDecoder().decode(viewer.slice((0x80*i) + 0xA, (0x80*i) + 0x16));
				
				//Get Shift-JIS Length
				var shift_jis_len = 0x43;
				for(var x = 0; x < 0x40; x++){
					if(!viewer[ico_offset + 0x4 + x]){
						shift_jis_len = (0x4 + x);
						break;
					}
				}
				var shift_jis = new TextDecoder('shift_jis').decode(viewer.slice(ico_offset + 0x4,
				ico_offset + shift_jis_len));

				//Add this to our memory card object
				target_mc.append(new icon(frame1, frame2, frame3, palette, frames,
				id, '', shift_jis));
				//Add to the Submission map
				submission_map.push(true);
			}
			window.console.log(target_mc);

			//Set duplicate games
			var save_list_len = target_mc.files.length;
			for(var i = 0; i < target_mc.files.length; i++){
				for(var j = i+1; j < target_mc.files.length; j++){
					if(target_mc.files[j].stat == LOCAL_DUPLICATE)
						continue;
					if(target_mc.files[i].cmp(target_mc.files[j])){
						window.console.log('Found Local duplicate: ' + 
							target_mc.files[i].name);
						target_mc.files[j].stat = LOCAL_DUPLICATE;
						submission_map[j] = false;
					}
				}
			}
			window.console.log(target_mc);
			//Verify step
			status_message.innerHTML = 'Checking with server...';
			var json_object = {}
			for(var i=0; i < target_mc.files.length; i++){
				if(!submission_map[i]){ // If disabled don't upload
					continue;	
				}
				json_object['icon' + i] = {
					id: target_mc.files[i].id,
					frames: target_mc.files[i].frames,
					frame1: target_mc.files[i].frame1.toBase64(),
					palette: target_mc.files[i].palette.U16toU8().toBase64(),
				};
				switch(target_mc.files[i].frames){
					case 3:
						json_object['icon' + i]['frame3'] = target_mc.files[i].frame3.toBase64();
						json_object['icon' + i]['frame2'] = target_mc.files[i].frame2.toBase64();
						break;

					case 2:
						json_object['icon' + i]['frame3'] = "None";
						json_object['icon' + i]['frame2'] = target_mc.files[i].frame2.toBase64();
						break;
					default:
						json_object['icon' + i]['frame3'] = "None"
						json_object['icon' + i]['frame2'] = "None"
						break;
				}
				//window.console.log(json_object[target_mc.files[i].id])
			}
			var response = await fetch("/verify", {
					method: "POST",
					headers: {
						"Content-Type" : "application/json",
					},
					body: JSON.stringify(json_object),
			});
		
			if(!response.ok){
				alert("The server is not responding properly. Please try again later.")
				//throw new Error('Response status: ${response.status}');
			}
			var return_json = await response.json();
			asdf = return_json;
			//Add new statuses
			window.console.log(return_json);
			for(var i = 0; i < target_mc.files.length; i++){
				if(target_mc.files[i].stat == LOCAL_DUPLICATE){
					continue;
				}
				window.console.log(return_json[target_mc.files[i].id]);
				window.console.log('"' + target_mc.files[i].id + "'");
				target_mc.files[i].stat = return_json[target_mc.files[i].id];
			}
			window.console.log(status_messages);

			//Start adding the game objects to the memory card
			status_message.innerHTML = '';

			//Create the HTML elements
			
			for(var i = 0; i < target_mc.files.length; i++){
				var added_html_el = make_mc_html_obj(i);
				status_message.appendChild(added_html_el);
			}
			run_animations();
			//Set the beforeunload event
			window.onbeforeunload = refresh_stop;
			
			return 0
		}

		//Open file (runs all the garbage above pretty much)
		var stat = opened_file.readAsArrayBuffer(file);
		
		if(!stat){
		//Clear the memory card's click actions
		memcard_button.onclick = '';

		//Add the cancel and submit buttons
		button_inputs.appendChild(button_cancel);
		button_inputs.appendChild(button_submit);
		}
		
	}
})();

//Starts everything
reset();


/* Handling file uploads and Drag & Drop*/

/*
var dragoverHandler = function(ev){
	ev.preventDefault();
}

var dropHandler = function(ev){
	ev.preventDefault();
	if(ev.dataTransfer.types[0] != 'Files'){
		window.console.log('Thing dragged is not a file, ignoring');
		return;
	}
	upload(ev.dataTransfer.files);
}*/

/* Setup memcard div */
/*
memcard_button.onclick = function(){file_input.click();};
memcard_button.ondragover = dragoverHandler;
memcard_button.ondrop = dropHandler;
*/
/* Setup the file upload box */
/*file_input.onchange = function(ev){upload(ev.target.files);};*/
