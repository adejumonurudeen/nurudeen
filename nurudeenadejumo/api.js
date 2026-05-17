/*
  ============================================================
  API.JS
  This is the MESSENGER file of the entire app.

  Whenever any page needs to talk to the server — to log in,
  load boards, create a card, delete a task — it goes through
  THIS file. No other file talks to the server directly.

  Think of api.js as the POST OFFICE of the app:
  - Every request (letter) goes through here
  - It knows the server address (BASE_URL)
  - It attaches the login token (stamp) to every request
  - It handles errors in one central place

  We use XMLHttpRequest (XHR) — the API format.
  ============================================================
*/


/* ============================================================
   1. CONFIGURATION
   Central settings used by all functions below.
   ============================================================ */

/*
  BASE_URL is the starting address of your backend server.
  All API routes are added onto the end of this.
  Example: BASE_URL + '/auth/login' = 'http://localhost:3000/api/auth/login'

  Change this one line when you move from local development
  to a live server — everything else updates automatically.
*/
var BASE_URL = 'http://localhost:3000/api';


/* ============================================================
   2. HELPER FUNCTION — getToken()
   Gets the user's login token from browser storage.
   Called internally before every request that needs auth.
   ============================================================ */

function getToken() {
  /*
    localStorage is the browser's built-in mini storage.
    'authToken' is the key name we saved the token under
    when the user successfully logged in.
  */
  return localStorage.getItem('authToken');
}


/* ============================================================
   3. CORE FUNCTION — apiRequest()
   This is the MAIN engine of api.js.
   Every other function below uses this one.
   It handles ALL communication with the server.

   Parameters (inputs it receives):
   - method   : 'GET', 'POST', 'PUT', or 'DELETE'
   - endpoint : the route path e.g. '/auth/login'
   - data     : the data to send (for POST/PUT). Can be null.
   - callback : a function to run when the server replies
   - needsAuth: true/false — does this request need a token?
   ============================================================ */

function apiRequest(method, endpoint, data, callback, needsAuth) {

  /* 
    Step 1: Create the XHR object.
    This is the tool that lets JavaScript talk to a server.
  */
  var xhr = new XMLHttpRequest();

  /*
    Step 2: Build the full URL.
    We join BASE_URL + endpoint to make the complete address.
    Example: 'http://localhost:3000/api' + '/auth/login'
           = 'http://localhost:3000/api/auth/login'
  */
  var url = BASE_URL + endpoint;

  /*
    Step 3: Open/prepare the request.
    - method   : what kind of request (GET, POST, etc.)
    - url      : where to send it
    - true     : async = don't freeze the page while waiting
  */
  xhr.open(method, url, true);

  /*
    Step 4: Tell the server we are sending JSON data.
    'Content-Type' is a standard header that tells the server
    what format the data we're sending is in.
    'application/json' = JSON format.
  */
  xhr.setRequestHeader('Content-Type', 'application/json');

  /*
    Step 5: If this request needs authentication (needsAuth = true),
    attach the user's token to the request header.
    The server reads this to confirm who is making the request.
    'Bearer' is just the standard format — like writing
    "Authorized by: [token]" at the top of the letter.
  */
  if (needsAuth) {
    var token = getToken();

    if (!token) {
      /*
        No token found but we need one.
        This means the user is not logged in.
        Run the callback with an error message and stop.
      */
      callback({ success: false, message: 'Not logged in. Please login again.' }, null);
      return; /* Stop this function here */
    }

    /* Attach the token to the request */
    xhr.setRequestHeader('Authorization', 'Bearer ' + token);
  }

  /*
    Step 6: Define what happens when the server replies.
    onreadystatechange fires multiple times as the request
    progresses. readyState 4 means it is FULLY complete.
  */
  xhr.onreadystatechange = function() {

    /* Only act when the request is completely done */
    if (xhr.readyState === 4) {

      /* 
        Try to parse the server's response as JSON.
        The server sends back text — JSON.parse converts it
        into a JavaScript object we can use.
      */
      var response;

      try {
        response = JSON.parse(xhr.responseText);
      } catch (e) {
        /*
          If the response is not valid JSON, create a
          simple error object so the app doesn't crash.
        */
        response = { message: 'Invalid response from server.' };
      }

      /*
        Check the HTTP status code:
        200 = OK (success)
        201 = Created (something was successfully made)
        These both mean everything went well.
      */
      if (xhr.status === 200 || xhr.status === 201) {
        /*
          Success! Run the callback and pass:
          - null         : no error
          - response     : the data from the server
        */
        callback(null, response);

      } else if (xhr.status === 401) {
        /*
          401 = Unauthorized.
          The token has expired or is invalid.
          Clear the bad token and send user to login page.
        */
        localStorage.removeItem('authToken');
        window.location.href = 'login.html';

      } else if (xhr.status === 403) {
        /*
          403 = Forbidden.
          The user is logged in but does not have
          permission to do this action.
        */
        callback({ success: false, message: 'You do not have permission to do this.' }, null);

      } else if (xhr.status === 404) {
        /*
          404 = Not Found.
          The thing being asked for does not exist on the server.
        */
        callback({ success: false, message: 'Resource not found.' }, null);

      } else if (xhr.status === 500) {
        /*
          500 = Internal Server Error.
          Something broke on the server side — not our fault.
        */
        callback({ success: false, message: 'Server error. Please try again later.' }, null);

      } else {
        /*
          Any other status code — generic error handler.
          Pass back whatever message the server sent.
        */
        callback({ success: false, message: response.message || 'Something went wrong.' }, null);
      }
    }
  };

  /*
    Step 7: Handle network errors.
    This fires if the request NEVER reached the server
    (e.g. no internet connection, server is offline).
  */
  xhr.onerror = function() {
    callback({ success: false, message: 'Network error. Check your internet connection.' }, null);
  };

  /*
    Step 8: SEND the request.
    - If we have data (POST/PUT), convert it to a JSON string first.
    - If no data (GET/DELETE), send null.
    JSON.stringify() converts a JS object → JSON string.
    Example: { email: 'a@b.com' } → '{"email":"a@b.com"}'
  */
  if (data) {
    xhr.send(JSON.stringify(data));
  } else {
    xhr.send(null);
  }

}


/* ============================================================
   4. AUTH API FUNCTIONS
   Everything related to login, register, and logout.
   ============================================================ */

/*
  Register a new user account.
  - userData : object with { name, email, password }
  - callback : function to run when server replies
*/
function apiRegister(userData, callback) {
  /*
    POST = we are SENDING data to create something new.
    '/auth/register' = the server route for registration.
    userData = the form data (name, email, password).
    false = no token needed (user isn't logged in yet).
  */
  apiRequest('POST', '/auth/register', userData, callback, false);
}

/*
  Log in an existing user.
  - credentials : object with { email, password }
  - callback    : function to run when server replies
*/
function apiLogin(credentials, callback) {
  apiRequest('POST', '/auth/login', credentials, callback, false);
}

/*
  Log out the current user.
  Tells the server to invalidate the token,
  then clears local storage.
*/
function apiLogout(callback) {
  apiRequest('POST', '/auth/logout', null, function(error, response) {
    /*
      Whether logout succeeds or fails on the server,
      we ALWAYS clear the local token and redirect to login.
      We don't want the user stuck if the server has an issue.
    */
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');

    /* Run the callback if one was provided */
    if (callback) callback(error, response);

    /* Send user to login page */
    window.location.href = 'login.html';

  }, true); /* true = needs auth token */
}

/*
  Validate if the current token is still valid.
  Called by index.html when the app first loads.
*/
function apiValidateToken(callback) {
  apiRequest('GET', '/auth/validate', null, callback, true);
}


/* ============================================================
   5. BOARD API FUNCTIONS
   Everything related to creating and managing boards.
   ============================================================ */

/*
  Get all boards that belong to the logged-in user.
*/
function apiGetBoards(callback) {
  apiRequest('GET', '/boards', null, callback, true);
}

/*
  Get a single board by its ID.
  - boardId : the unique ID of the board (from the database)
*/
function apiGetBoard(boardId, callback) {
  apiRequest('GET', '/boards/' + boardId, null, callback, true);
}

/*
  Create a new board.
  - boardData : object with { title, background, visibility }
*/
function apiCreateBoard(boardData, callback) {
  apiRequest('POST', '/boards', boardData, callback, true);
}

/*
  Update an existing board's details.
  - boardId   : ID of the board to update
  - boardData : object with the fields to update { title, background }
*/
function apiUpdateBoard(boardId, boardData, callback) {
  apiRequest('PUT', '/boards/' + boardId, boardData, callback, true);
}

/*
  Permanently delete a board.
  - boardId : ID of the board to delete
*/
function apiDeleteBoard(boardId, callback) {
  apiRequest('DELETE', '/boards/' + boardId, null, callback, true);
}


/* ============================================================
   6. COLUMN API FUNCTIONS
   Columns are the vertical lists on a board
   (e.g. "To Do", "In Progress", "Done").
   ============================================================ */

/*
  Get all columns for a specific board.
  - boardId : the board whose columns we want
*/
function apiGetColumns(boardId, callback) {
  apiRequest('GET', '/boards/' + boardId + '/columns', null, callback, true);
}

/*
  Create a new column on a board.
  - boardId    : which board to add the column to
  - columnData : object with { title }
*/
function apiCreateColumn(boardId, columnData, callback) {
  apiRequest('POST', '/boards/' + boardId + '/columns', columnData, callback, true);
}

/*
  Update a column (e.g. rename it).
  - columnId   : ID of the column to update
  - columnData : object with { title }
*/
function apiUpdateColumn(columnId, columnData, callback) {
  apiRequest('PUT', '/columns/' + columnId, columnData, callback, true);
}

/*
  Delete a column from a board.
  - columnId : ID of the column to delete
*/
function apiDeleteColumn(columnId, callback) {
  apiRequest('DELETE', '/columns/' + columnId, null, callback, true);
}


/* ============================================================
   7. CARD API FUNCTIONS
   Cards are the individual tasks inside each column.
   ============================================================ */

/*
  Get all cards inside a specific column.
  - columnId : the column whose cards we want
*/
function apiGetCards(columnId, callback) {
  apiRequest('GET', '/columns/' + columnId + '/cards', null, callback, true);
}

/*
  Get a single card's full details.
  - cardId : the ID of the card
*/
function apiGetCard(cardId, callback) {
  apiRequest('GET', '/cards/' + cardId, null, callback, true);
}

/*
  Create a new card inside a column.
  - columnId : which column to add the card to
  - cardData : object with { title, description, dueDate, priority }
*/
function apiCreateCard(columnId, cardData, callback) {
  apiRequest('POST', '/columns/' + columnId + '/cards', cardData, callback, true);
}

/*
  Update an existing card.
  - cardId   : ID of the card to update
  - cardData : object with the fields to update
*/
function apiUpdateCard(cardId, cardData, callback) {
  apiRequest('PUT', '/cards/' + cardId, cardData, callback, true);
}

/*
  Move a card to a different column (drag and drop result).
  - cardId   : ID of the card being moved
  - moveData : object with { columnId, position }
*/
function apiMoveCard(cardId, moveData, callback) {
  apiRequest('PUT', '/cards/' + cardId + '/move', moveData, callback, true);
}

/*
  Delete a card permanently.
  - cardId : ID of the card to delete
*/
function apiDeleteCard(cardId, callback) {
  apiRequest('DELETE', '/cards/' + cardId, null, callback, true);
}


/* ============================================================
   8. COMMENT API FUNCTIONS
   Comments are messages left on a card by team members.
   ============================================================ */

/*
  Get all comments on a specific card.
  - cardId : the card whose comments we want
*/
function apiGetComments(cardId, callback) {
  apiRequest('GET', '/cards/' + cardId + '/comments', null, callback, true);
}

/*
  Add a new comment to a card.
  - cardId      : which card to comment on
  - commentData : object with { text }
*/
function apiAddComment(cardId, commentData, callback) {
  apiRequest('POST', '/cards/' + cardId + '/comments', commentData, callback, true);
}

/*
  Delete a comment.
  - commentId : ID of the comment to delete
*/
function apiDeleteComment(commentId, callback) {
  apiRequest('DELETE', '/comments/' + commentId, null, callback, true);
}


/* ============================================================
   9. MEMBERS API FUNCTIONS
   Managing who has access to a board.
   ============================================================ */

/*
  Get all members of a board.
  - boardId : the board whose members we want
*/
function apiGetMembers(boardId, callback) {
  apiRequest('GET', '/boards/' + boardId + '/members', null, callback, true);
}

/*
  Invite a new member to a board by their email.
  - boardId    : the board to invite them to
  - memberData : object with { email, role }
*/
function apiInviteMember(boardId, memberData, callback) {
  apiRequest('POST', '/boards/' + boardId + '/members', memberData, callback, true);
}

/*
  Remove a member from a board.
  - boardId  : the board to remove them from
  - memberId : the ID of the member to remove
*/
function apiRemoveMember(boardId, memberId, callback) {
  apiRequest('DELETE', '/boards/' + boardId + '/members/' + memberId, null, callback, true);
}


/* ============================================================
   10. PROFILE API FUNCTIONS
   Viewing and updating the current user's own profile.
   ============================================================ */

/*
  Get the logged-in user's profile data.
*/
function apiGetProfile(callback) {
  apiRequest('GET', '/users/profile', null, callback, true);
}

/*
  Update the user's profile information.
  - profileData : object with { name, avatar, bio }
*/
function apiUpdateProfile(profileData, callback) {
  apiRequest('PUT', '/users/profile', profileData, callback, true);
}

/*
  Change the user's password.
  - passwordData : object with { currentPassword, newPassword }
*/
function apiChangePassword(passwordData, callback) {
  apiRequest('PUT', '/users/password', passwordData, callback, true);
}


/* ============================================================
   11. NOTIFICATIONS API FUNCTIONS
   ============================================================ */

/*
  Get all notifications for the logged-in user.
*/
function apiGetNotifications(callback) {
  apiRequest('GET', '/notifications', null, callback, true);
}

/*
  Mark a notification as read.
  - notificationId : ID of the notification to mark
*/
function apiMarkNotificationRead(notificationId, callback) {
  apiRequest('PUT', '/notifications/' + notificationId + '/read', null, callback, true);
}

/*
  Mark ALL notifications as read at once.
*/
function apiMarkAllNotificationsRead(callback) {
  apiRequest('PUT', '/notifications/read-all', null, callback, true);
}


/* ============================================================
   12. UTILITY FUNCTION — saveAuthData()
   Called right after a successful login or register.
   Saves the token and user info to localStorage so the
   app remembers who is logged in across pages.
   ============================================================ */

function saveAuthData(token, user) {
  /*
    localStorage.setItem(key, value) saves data in the browser.
    JSON.stringify converts the user object into a string
    because localStorage only stores strings, not objects.
  */
  localStorage.setItem('authToken', token);
  localStorage.setItem('userData', JSON.stringify(user));
}


/* ============================================================
   13. UTILITY FUNCTION — getSavedUser()
   Retrieves the saved user data from localStorage.
   Used by pages that need to display the user's name or avatar.
   ============================================================ */

function getSavedUser() {
  var userData = localStorage.getItem('userData');

  if (userData) {
    /*
      JSON.parse converts the stored string BACK into
      a JavaScript object so we can use userData.name etc.
    */
    return JSON.parse(userData);
  }

  return null; /* No user data found */
}