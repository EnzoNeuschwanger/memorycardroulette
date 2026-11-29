# Memory Card Roulette

Bitbucket link: https://eneuschw@bitbucket.org/cs322/memory-card-roulette.git

Github mirror link: https://github.com/EnzoNeuschwanger/memorycardroulette.git

Canvas video link (I couldn't figure out how to link to the video, so it's included in both the repo and the canvas submission).

This video is also included in the repo in as Demo Video.mp4

A game of chance, with Playstation memory cards.

## Dependacies/Stack

This game uses Docker + Python3/Flask + MongoDB + JavaScript/HTML5

The Python Flask server uses:
* Flask
* pep8
* autopep8
* pymongo

The JavaScript front end does **not** use any additonal libraries such as JQuery.

## Running the server

### Using Docker

You can use the docker compose file in the root of the directory to start up the web server and MongoDB server by running:

````bash
$ docker compose up --build
````

You can also modify the docker compose file to setup port forwarding, as by default the web server listens on port 5000.

### Webserver sans Docker

You can run the web server locally, which allows for easier development since you don't have to kill and rebuild the docker container for a change.

To do this, first check that you have all the python dependencies.

If you use ````pip```` to manage your python packages, you can run:

````bash
$ pip install -r server/requirements.txt
````

Which should install all the required packages.

you will also need to set the Database's IP address as an environment variable. 

On Linux if you are using Bash run:
````bash
$ export DB_TCP_ADDR=XXX.XXX.XXX.XXX  // Replace the XXX with the Database's IP
````

Other shells can use different commands than ````export````, although if you are using a different shell to bash you probably already know this.

After setting the variable, you can run server.py in the server folder, in python:

````bash
python3 server.py       // Sometimes it's just "python" on OSes where python2 is deprecated
````

## Usage
By default the webserver operates on port 5000. You can access it in a web browser by going to http://127.0.0.1:5000.

### Playing the Game
The game can be played at the web server's index page (/). Press the giant green button to start the game.

The game will then grab 8 random game titles and put them on the left side of the screen. It will also generate an icon in the center, made of 4 icons from 4 of the games on the left. On the right, there are 4 empty slots labeled from 1 to 4. These slots represent the 4 unique segments of the center icon. Drag a game title from the left over to one of these empty slots to make a guess for that segment of icon. If you are not confident in a guess, you can always drag the game back to the left, or use the "Clear Board" button to reset the entire right side. Once you are happy with your guess you can press submit and the game will tally up your score.

There is more information on the bottom of the game's webpage on how to play and how score is tallied.

### Uploading Icons

New icons can be uploaded on the submit page (/submit).

On this page, you will see a memory card icon, where you can drag and drop a memory card file, or click to open a file browser to open one. 

Currently the memory card routines only support these formats:
* RAW (A raw dump of a PSX Memory Card. Also used on the PS3's Virtual Memory Cards) 
* PSP (The format used for the Playstation Classics line on the PSP)
* Dexdrive (The format used for a 90s memory card dumper tool) 

After opening your file, the label on the memory card icon will populate with all the saves on your file.

Save files will either be cyan or red. 

Cyan means your icon hasn't been uploaded the server yet

Red means your icon either has been uploaded to the server, or is a duplicate to another icon already on your card.

To submit, type in the names of all the save files that are cyan and click the submit button just below the memory card icon

### Backing up your database

To make a backup run the command on your MongoDB server:
````bash
$ mongodump
````

If you are running your MongoDB server in Docker, then you'll need to remote into it

First find the ID of your docker containter:
````bash
$ docker ps
```` 
Output:
````
CONTAINER ID   IMAGE     COMMAND                  CREA...
XXXXXXXXXXXX   mongo     "docker-entrypoint.s…"   6 minu... //The string of Xs will be your container ID
````

Next run this command to make the dump:

````bash
$ docker exec -it XXXXXXXX mongodump   //Remember to replace the Xs with your container ID
````

After you've created the dump, it should be in the folder ````/dump/memcard_roulette/main_collection````.

Copy this off your MongoDB server and keep this safe.

For Docker Users the command is:
````bash
$ docker cp XXXXXXXX:/dump /path/you/want/your/backup/  //Remember to replace the Xs with your container ID
````

### Importing your Database

First copy over your backup of the database to your MongoDB server.

If you are using if you are using a docker containter for MongoDB or the Docker Compose file for the entire program, then use this series of commands:

First find the ID of your docker containter:
````bash
$ docker ps
```` 
Output:
````
CONTAINER ID   IMAGE     COMMAND                  CREA...
XXXXXXXXXXXX   mongo     "docker-entrypoint.s…"   6 minu... //The string of Xs will be your container ID
````

Next copy your datebase backup into the MongoDB instance:

````bash
$ docker cp /path/to/your/<db_backup> XXXXXXXX:/   //Remember to replace the Xs with your container ID
````

After copying the database backup to your MongoDB, you can run the restore command on it to install the database

Docker:
````bash
$ docker exec -it XXXXXXXX mongorestore <db_backup>/dump/memcard_roulette/main_collection.bson
````

Regular MongoDB server:
````bash
$ mongorestore <db_backup>/dump/memcard_roulette/main_collection.bson
````

After this the Database should be up and running!

Memory Card Roulette will only look for icons in the database named "memcard_roulette" in the collection "main_collection". Check that they are there, as if they are not there, then they won't be used

Docker will only run as root, unless your user is in the docker group. So make sure to either run these commands using ````sudo```` or ````doas```` (which is what I prefer), ````su```` into root or add yourself to the docker group.

### Deleting Games
Deleting a specific game can be done by making a DELETE request to the ````/del```` address. You will need the password and game's id.

The password is created and printed to the terminal every time the server starts up:
````
Trying to connect to MongoDB
Connected!
Admin Password = b'XXX...   //The password encoded as base64
Hash = (-)XXXXXX...         //The password's hash
Use this password to manage the DB from the webserver
````

After getting the admin password, you can use a program like ````curl```` to delete a game:

````bash
$ curl -X DELETE "http://127.0.0.1:5000/del?pw=<base64_PasswordHere>&id=<GameID_Here>"
````
If your request was sucessful you'll recieve back the message:
````
Removed <GameID_here>
````
All failed requests return the same message for security:
````
Could not find game requested to be deleted!
````

If you need more direct control/access, it is recommened you access the MongoDB server directly.


## QnA

### Why did you make THIS?

I've been a retro gamer for as long as I can remember and Memory Card Art has always interested me. It's a very limiting medium: you only get 3 (at most) 16x16 images and 1 16 bit color palette to make something that represents your game. Out of this we got many beautiful, impressive and amazing icons. In the past, [I've written programs in the past that decode data on Playstation Memory Cards](https://github.com/Enzoaperson/psxmem) and while thinking of what to do for this project I though: "Do what you know".

### What's cool about your project? (what makes it unique or interesting?) 

The coolest part is that the game uses the actual memory card files to work, and that they are user uploadable! Other sites that work with these icons such as [memcard.art](https://memcard.art/) preprocess the icons into GIFs and icons are manually uploaded by the Sysadmin. I think the user uploading aspect would encourage a community to spring up and try to upload as many icons as they can!

I think this also quite a unique concept for a game as I haven't seen anything like it before. The previously mentioned [memcard.art](https://memcard.art/), is just a gallery of icons. 

The size of the original Playstation's library would also make a game like this interesting and even a fun challenge. According to Wikipedia, [there are 4053 games for the original Playstation](https://en.wikipedia.org/wiki/List_of_PlayStation_(console)_games_(A%E2%80%93L)). By my calculations, if all of those icons were uploaded to my game then there would over 66 billion unique icon combinations and games to play (not including games with multiicons).

The style of the site is also quite cool. I tried to make it feel like a celibration of the original Playstation and Playstation as a whole. I'm really happy with how the draggable games look, since they look like actual CD Jewel cases they came in. I also like the little buttons I made. I made regular buttons look like the face buttons on a PSX Controller, and toggles the analog button and red light on the original DualShock.

### What AI Tool(s) did you use, and for what specific task? 

ChatGPT was used to generate some tools that didn't already exist from my previous projects of working on Playstation Memory Cards. One of these was a tool that helped with converting assets from 8bpp Indexed raw bitmaps to 4bpp Indexed raw bitmaps. I used this to convert the play button into a Playstation friendly format so I could use the drawing routines I had made for the game. I had it generate it in C, since it's a language I'm familar enough in to catch the AI if it messed up any way. The AI interestingly generated it so that it would take the High Nibble of the icon instead of the lower half, which did not work. This is because when I made the image in GIMP and exported it, the image only had 16 colors so each byte began with 0, so the AI's program would've just made a file with all 0s (I don't entirely blame it as I didn't specifiy). It was an easy fix though, I just changed the line where it got the bits to do ````& 0x0f```` instead of ```` >> 4 ````

I also used Google Gemini to do research and ask questions on working with JavaScript, HTML, CSS and MongoDB (parts I was not super strong at). As an example prompt, I would ask it stuff like: "How to do animation in JavaScript?" and it would return with some function and a description of how to use it.

### What did you learn by applying the code / building the project?
I learnt alot about Javascript. More then I could list, but here are a few things:
* I learnt howAJAX is done without JQuery. I used the newer Fetch API instead. It also involved me learning alot about JSONs and how to properly format and create them in Python (using flask.jsonify and having JS Fetch make one out of a JS Object).
* I learnt how to handle opening and accessing files.
* I learnt how to integrate it with HTML DOM and HTML 5 features. The game is built around HTML5's Canvas and Drag & Drop APIs.

I learnt how to send binary data over the web using Base64. This was extremely important as I decided early on that the server was going to store and retrieve the icons as raw data instead of converting them to a GIF or PNG.

I learnt alot of CSS. It was extremely confusing, but I'm very prowd of how it looks on the pages! I tried to replicate the appearance of the original Playsation's "BIOS", while also adding my own flairs and I think I did a good job.

I learnt how to make an SVG using Inkscape! It doesn't sound that impressive, especially because I made a triangle but I've been meaing to mess with that program more so I am happy.

Finally, I learnt how to randomly access data from a MongoDB database.

### What were the main technical challenges? How did you solve them?
There were 3 major technical problems

1. Figuring out how to store the game icons in the MongoDB database was a challenge. Before adding MongoDB to the project, I had implemented a dictionary to act as a database to test uploading code and the game. This worked great, and I though that since I was using a dictonary that this would transfer over. I didn't understand what it meant by "MongoDB" uses dictonaries, and my dictonary system was that a game's ID would resolve to a custom game class object that I built. Instead of figuring out how to make these game objects work with MongoDB, I decided to just rewrite the uploading and pulling code to create and work with dictionary objects instead.

Another issue I ran into was handling games with multiple icons. As an example, Metal Gear Solid changes the icon on your save file depending on if you get the good ending or bad ending. Originally I was just going to store the game's icon with an attached game name, but the problem could arise where you roll two games with the same name but different icons. So you'd get two game titles that are the exact same, and you don't know which name is assoiated with which specific icon, which could cause instances where you guess the right name but just not the right version and get knocked points. I made the executive decision to instead collect icons into a games dictionary that would then be stored in the MongoDB database and when choosing random games, if the game has multiple icons then to choose one at random. I though this made sense since it would fix the problem and I also felt that if two icons are from the same game, they stylisticly would look similar and could make the game easier. 

2. Getting animations running was daunting. I had no idea where to start, so I used google and it told me of a few JavaScript functions such as setInterval, setTimeout and requestAnimationFrame. I am somewhat familar with SetInterval, as I've written some things in ActionScript 2.0 in Flash (My little bits of AS 2 knowledge have gone along way here). Although, I decided on setTimeout, since it would give me finer control of when to stop animations (I essentially treated it as a recursive function, by having it call setTimeout with it's function and updated variables). As I worked on it finding and fixing edge cases (for example: transparent icons drawing over eachother causing the icon behind to be visible), it snowballed it a whole icon redrawing system. The best part was that SetTimeout didn't work, as animations from it were extremely choppy (it's not designed for animation). Thankfully, requestAnimationFrame was similar enough to setTimeout that it was easy to rewrite that bit to use it.

3. A general theme across all parts of the project was that HTML DOM integration in JavaScript is clunky to say the least. I tried all sorts of weird ways to modify, add or remove parts of the DOM (mainly using the .innerHTML variable) that didn't work. I figure out that using the built in functions to mess with the DOM like .getchild, nextElementSibling and createElement and making anonymous functions intead of trying to build functions out of strings to embed variables, worked WAY better.
