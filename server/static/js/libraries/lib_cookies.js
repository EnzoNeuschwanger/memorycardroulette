/*
 * Lib Cookie
 *
 * Handles cookies
 * Written by Enzo Neuschwanger
 * With help from w3's page on cookies: https://www.w3schools.com/js/js_cookies.asp
 */

/* Settings (default set in other libs) */
var transparency    // in lib_icon.js
var start_animating // in lib_icon.js

/* Constants */
//The cookie is cleared after 30 days
var days_30 = 30 * 24 * 60 * 60 * 1000 	     // 90 days * 24 hours * 60 minutes * 60 seconds * 1000 milliseconds
var unix_epoc = (new Date(0)).toUTCString(); // Used for clearing a cookie

//Goes through and deletes all cookies
function clearAllCookies(){
	//If the cookie is empty then do nothing
	if(document.cookie == ''){
		return;
	}
	keys = document.cookie.split("; ");
	for(var i = 0; i < keys.length; i++){
		document.cookie = keys[i].split("=")[0] + '; expires=' + unix_epoc;
	}
}

//Updates all the cookies max-age to 30 days from the day it's ran
function updateAllCookies(){
	//If the cookie is empty then do nothing
	if(document.cookie == ''){
		return;
	}
	keys = document.cookie.split("; ");
	for(var i = 0; i < keys.length; i++){
		document.cookie = keys[i] + '; expires=' + new Date((new Date).getTime() + days_30); 
	}
}

//Gets the value of a cookie
function getCookie(name){
	//If the cookie is empty then return nothing
	if(document.cookie == ''){
		return -1
	}
	keys = document.cookie.split("; ");
	for(var i = 0; i < keys.length; i++){
		if(keys[i].split("=")[0] == name){
			//Return cookie
			return keys[i].split("=")[1]; 
		}
	}
	return -1;
}

//Changes a cookie
function setCookie(name, val){
	document.cookie = name + '=' + val + '; expires=' + new Date((new Date).getTime() + days_30) + '; path=/';
}

//Clears a specific cookie
function clearSpecificCookie(){
	document.cookie = 'settings=f,f; expires=' + (new Date(0)).toUTCString();
}

/* Restore settings and Refresh Cookies*/
if(document.cookie != ''){
	updateAllCookies();

	//Get settings
	var transparency_cookie = getCookie('transparency');
	var ani_start_cookie = getCookie('start_animating');
	
	//Reset transparency
	if(transparency_cookie == 'true'){
		transparency = true;
	}else if(transparency_cookie == 'false'){
		transparency = false;
	}

	//Reset ani_start
	if(ani_start_cookie == 'true'){
		start_animating = true;
	}else if(ani_start_cookie == 'false'){
		start_animating = false;
	}
}

