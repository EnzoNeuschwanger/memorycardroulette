import flask, os, sys, base64, pymongo
from random import seed, randrange, choice
from icon import draw_icon_term

app = flask.Flask(__name__)

seed()

#Setting up the database
db_ip = os.environ['DB_TCP_ADDR']
db_port = 27017

client = pymongo.MongoClient(db_ip, db_port)
print("Trying to connect to MongoDB")
try:
    client.server_info()
    print("Connected!")
except:
    sys.exit(f"Unable to connect to the MongoDB server at {db_ip}:{db_port}! Check that MongoDB is running!")
database = client['memcard_roulette']
main_collection = database.main_collection

# For Testing
#main_collection.drop()

# Make an Admin Password
password_hash = ''
def make_random_password():
    global password_hash
    global pwd
    password = os.urandom(24)
    password_hash = hash(password)
    print(f"Admin Password = {base64.urlsafe_b64encode(password)}")
    print(f"Hash = {password_hash}")
    print(f"Use this password to manage the DB from the webserver")
make_random_password()


######################################
# Functions to make dicts for the DB
#####################################

def make_bitmap(palette, frame1, frame2, frame3):
    return {'palette': palette, 
            'frame1': frame1, 'frame2': frame2, 
            'frame3': frame3}

def make_game(ident, name, bmp):
    return {'id': ident, 'name': name, 'bmps': {'main': bmp}}


########################
# The Webserver portion
########################

# Game index page
@app.route("/")
@app.route("/index")
def index():
    return flask.render_template('index.html')

# Icon Submission pages
@app.route("/submit-sucess")
def good_submission():
    return flask.render_template('submit_sucess.html')

@app.route("/submit-failure")
def bad_submission():
    return flask.render_template('submit_failure.html')

@app.route("/submit")
def submission():
    return flask.render_template('submit.html')

# Miscellaneous pages
@app.route("/about")
def about():
    return flask.render_template('about.html')

#Display the Favicon
@app.route("/favicon.ico")
def make_favicon():
    return flask.redirect("/static/assets/favicon.png")

# Generic Error Handling
@app.errorhandler(404)
def error_404(e):
    return flask.render_template('error.html', err=404, msg="The file or page you're lookinng for does not exist."), 404


##################
# WebAPI Portion
##################

#CRUD Method Create & Update
@app.route("/upload", methods=['POST'])
def upload():
    global database
    print("New upload session{")
    return_status = {"status" : "ok"}
    uploaded_file = flask.request.get_json()
#Check if the file is actually there
    if uploaded_file is None:
        return_status = {"status" : "failed"}
        return flask.jsonify(return_status)
    for icons in uploaded_file.values():
        print(f"A user has uploaded: {icons['id']}")
       
#Sanity checks
        #Check Icon sizes
        if(len(base64.standard_b64decode(icons['frame1'])) != 128):
            print("Icon Rejected: Frame 1 is not 128")
            continue

        if icons['frame2'] != "None":
            if(len(base64.standard_b64decode(icons['frame2'])) != 128):
                print("Icon Rejected: Frame 2 is not 128")
                continue
        
        if icons['frame3'] != "None":
            if(len(base64.standard_b64decode(icons['frame3'])) != 128):
                print("Icon Rejected: Frame 3 is not 128")
                continue

        #Check Palette size
        if len(base64.standard_b64decode(icons['palette'])) != 32:
            print("Icon Rejected: Color Palette is not 32")
            continue
        print(icons['name'])

        if icons['name'] == '':
            print("Icon Rejected: Has no name")
            continue
#Visual Info
        #Draw the icons
        draw_icon_term(base64.standard_b64decode(icons['frame1']), base64.standard_b64decode(icons['palette']))
        if icons['frame2'] != "None":
            draw_icon_term(base64.standard_b64decode(icons['frame2']), base64.standard_b64decode(icons['palette']))
            if icons['frame3'] != "None":
                draw_icon_term(base64.standard_b64decode(icons['frame3']), base64.standard_b64decode(icons['palette']))

#DB Checks
        if main_collection.count_documents({ 'id': { '$eq': icons['id']}}) != 1:
            #Add the new game to the database
            bmps = make_bitmap(icons['palette'], icons['frame1'], icons['frame2'], icons['frame3']);
            game = make_game(icons['id'], icons['name'], bmps)
            print("This game was not already in the database, adding")
            main_collection.insert_one(game)
        else:
            print('Game is already in database. Checking uniqueness')
            bmp = make_bitmap(icons['palette'], icons['frame1'], icons['frame2'], icons['frame3']);
            bmps_database = main_collection.find({ 'id': { '$eq': icons['id']}}, {'bmps': 1})[0]['bmps']
            if bmp not in bmps_database.values():
                print('Icon is unique, adding')
                bmps_database['alt'.join(str(len(bmps_database)))] = bmp
                main_collection.update_one({'id': icons['id']}, {'$set': {'bmps': bmps_database}})
            else:
                print("Icon was already in the database, skipping :(")
        
    print("}")
    #return flask.redirect(flask.url_for('good_submission'))
    return flask.jsonify(return_status)

# This one returns a JSON file saying whether or not it's in the Datatbase
@app.route("/verify", methods=['POST'])
def verifty():
    print("New verify session{")
    return_status = {"status" : "ok"}
    uploaded_file = flask.request.get_json()
    if uploaded_file is None:
        return_status = {"status" : "failed"}
        return flask.jsonify(return_status)
    for icons in uploaded_file.values():
        if main_collection.count_documents({ 'id': { '$eq': icons['id']}}) != 1:
            return_status[icons['id']] = "new_game";
        else:
            print('Game is already in database. Checking uniqueness')
            bmp = make_bitmap(icons['palette'], icons['frame1'], icons['frame2'], icons['frame3']);
            bmps_database = main_collection.find({ 'id': { '$eq': icons['id']}}, {'bmps': 1})[0]['bmps']
            if bmp not in bmps_database.values():
                return_status[icons['id']] = 'new_icon';
            else:
                return_status[icons['id']] = 'preexisting_icon';
    return return_status

#################
# Read Requests
################
@app.route("/get")
def get_specific_icon():
    """ This method will return a game from the database based on the ID given
    """
    try:
        icon_requested = flask.request.args.get('id')
    except:
        icon_requested = None
    #If nothings requested then tell user that
    if icon_requested is None:
        return flask.jsonify({'status' : 'NO_ID_GIVEN'})
    #If id not in DB then tell user that
    if main_collection.count_documents({ 'id': { '$eq': icon_requested}}) != 1:
        return flask.jsonify({'status' : 'NOT_IN_DATABASE'})
    #Else return game
    return flask.jsonify({'game' : main_collection.find({ 'id': { '$eq': icon_requested}}, {'_id': 0})[0]})


@app.route("/get-random", methods=["POST"])
def get_random_icon():
    """ This method will return the amount of random icons requested
        The icons requested should all be unique and fail if too many are requested
    """
    try:
        icons_requested = int(flask.request.form['num'])
    except:
        icons_requested = 1

    if(icons_requested < 1):
        return flask.jsonify({'status': 'REQUEST_TOO_SMALL'})
    
    if(icons_requested > main_collection.count_documents({})):
        return flask.jsonify({'status': 'TOO_MANY_REQUESTS'})
    
    return_data = {'status' : 'OK'}
    return_games = {}
    for i in range(icons_requested):
        _id, ident, name, bmps = main_collection.aggregate([{'$sample': {'size':1}}]).try_next().values()
        while ident in return_games.values():
            _id, ident, name, bmps = main_collection.aggregate([{'$sample': {'size':1}}]).try_next().values()
        return_games['icon' + str(i)] = ident
        random_bmp =  choice(list(bmps.values()))
        return_data['icon' + str(i)] = {'id': ident, 'name': name, 
                                        'palette': random_bmp['palette'],
                                        'frame1': random_bmp['frame1'],
                                        'frame2': random_bmp['frame2'],
                                        'frame3': random_bmp['frame3']
                                        } 
    return flask.jsonify(return_data)

@app.route("/del", methods=["DELETE"])
def delete():
    global password_hash
    try:
        pw = flask.request.args['pw']
        #print(f"Password receved: {pw}")
        print(f"Hash receved: {hash(base64.urlsafe_b64decode(pw))}")
        if password_hash == hash(base64.urlsafe_b64decode(pw)):
            #print("Checking for ID requested")
            icon_requested = flask.request.args.get('id')
            if main_collection.count_documents({ 'id': { '$eq': icon_requested}}) == 1:
                main_collection.delete_one({'id': icon_requested})
                print(f"Removed {icon_requested}")
                return f"Game {icon_requested}, had been deleted\n"
        return "Could not find game requested to be deleted\n"
    except:
        #Purposely kindof vauge error messages, so that a hacker doesn't know whats happening here
        return "Could not find game requested to be deleted!\n"


######################
# Run program
######################
if __name__ == "__main__":
    app.run(host='0.0.0.0') #, ssl_context="adhoc")
