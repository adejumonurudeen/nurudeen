/*
  ============================================================
  ROUTER.JS
  This is the TRAFFIC DIRECTOR of the entire app.

  A router decides:
  - Which page should a user see right now?
  - Is the user logged in or not?
  - Should they be allowed to visit this page?
  - If they type a wrong URL, where do they go?

  Think of it like a security guard at a building:
  - No ID (no token)?  → Go to the login door
  - Has valid ID?      → Welcome, here is your floor
  - Wrong floor?       → Let me take you to the right place

  Every page in the app calls this router to check
  if the user is allowed to be there.
  ============================================================
*/


/* ============================================================
   1. PAGE DEFINITIONS
   A map of every page in the app.
   Each page has:
   - file     : the HTML file name
   - auth     : does the user need to be logged in?
   - title    : what shows in the browser tab
   ============================================================ */

var PAGES = {
  'index'        : { file: 'index.html',        auth: false, title: 'TaskFlow' },
  'login'        : { file: 'login.html',        auth: false, title: 'TaskFlow | Login' },
  'register'     : { file: 'register.html',     auth: false, title: 'TaskFlow | Register' },
  'home'         : { file: 'home.html',         auth: true,  title: 'TaskFlow | My Boards' },
  'board'        : { file: 'board.html',        auth: true,  title: 'TaskFlow | Board' },
  'card-details' : { file: 'card-details.html', auth: true,  title: 'TaskFlow | Card' },
  'members'      : { file: 'members.html',      auth: true,  title: 'TaskFlow | Members' },
  'profile'      : { file: 'profile.html',      auth: true,  title: 'TaskFlow | Profile' },
  'notification' : { file: 'notification.html', auth: true,  title: 'TaskFlow | Notifications' },
  'admin'        : { file: 'admin.html',        auth: true,  title: 'TaskFlow | Admin' },
};

/*
  PUBLIC PAGES — pages that do NOT need a login.
  If a logged-in user visits these, redirect them to home.
*/
var PUBLIC_PAGES = ['login', 'register', 'index'];

/*
  PROTECTED PAGES — pages that DO need a login.
  If a logged-out user visits these, redirect them to login.
*/
var PROTECTED_PAGES = ['home', 'board', 'card-details', 'members', 'profile', 'notification', 'admin'];


/* ============================================================
   2. HELPER — getCurrentPage()
   Figures out which page the user is currently on
   by reading the URL filename.

   Example:
   URL = 'http://localhost/board.html'
   Returns: 'board'
   ============================================================ */

function getCurrentPage() {

  /*
    window.location.pathname gives the URL path.
    Example: '/taskflow/board.html'
    We only want 'board.html' — the filename at the end.
  */
  var path = window.location.pathname;

  /*
    split('/') breaks the path by every '/' character.
    Example: '/taskflow/board.html'.split('/')
           = ['', 'taskflow', 'board.html']
    pop() takes the LAST item = 'board.html'
  */
  var filename = path.split('/').pop();

  /*
    If the filename is empty (URL ends in /) or is just
    'index.html', we are on the home/index page.
  */
  if (!filename || filename === 'index.html') {
    return 'index';
  }

  /*
    Remove the '.html' part to get just the page name.
    Example: 'board.html'.replace('.html', '') = 'board'
  */
  var pageName = filename.replace('.html', '');

  return pageName;
}


/* ============================================================
   3. HELPER — isLoggedIn()
   Checks if the user has a login token saved.
   Returns true (logged in) or false (not logged in).
   ============================================================ */

function isLoggedIn() {
  /*
    localStorage.getItem() returns the token string if it exists,
    or null if it does not.
    !! converts the value to true or false:
    - !!('some-token-string') = true
    - !!(null)                = false
  */
  return !!localStorage.getItem('authToken');
}


/* ============================================================
   4. HELPER — getUserRole()
   Gets the saved role of the logged-in user.
   Used to restrict admin pages to admin users only.
   Returns: 'admin', 'member', or null
   ============================================================ */

function getUserRole() {
  /*
    When the user logs in, we save their data including role.
    JSON.parse converts the saved string back to an object.
  */
  var userData = localStorage.getItem('userData');

  if (userData) {
    try {
      var user = JSON.parse(userData);
      return user.role || 'member'; /* Default to 'member' if no role saved */
    } catch (e) {
      return null;
    }
  }

  return null;
}


/* ============================================================
   5. HELPER — navigateTo()
   Sends the user to a different page.

   Parameters:
   - pageName : the key from PAGES object e.g. 'login', 'home'
   - params   : optional extra data to add to the URL
                e.g. { boardId: '123' } adds ?boardId=123
   ============================================================ */

function navigateTo(pageName, params) {

  /* Look up the page details from our PAGES map */
  var page = PAGES[pageName];

  /* If page name is not found, go to login as a safe default */
  if (!page) {
    window.location.href = 'login.html';
    return;
  }

  /* Start building the URL with just the file name */
  var url = page.file;

  /*
    If extra params were passed, add them to the URL as
    a query string: ?key=value&key2=value2
    Example: navigateTo('board', { boardId: '123' })
           → 'board.html?boardId=123'
  */
  if (params && typeof params === 'object') {

    var queryParts = []; /* Will hold each 'key=value' piece */

    /* Loop through every key in the params object */
    for (var key in params) {
      if (params.hasOwnProperty(key)) {
        /*
          encodeURIComponent makes sure special characters
          in values are safe for URLs.
          e.g. 'hello world' becomes 'hello%20world'
        */
        queryParts.push(key + '=' + encodeURIComponent(params[key]));
      }
    }

    /* Join all parts with & and add ? at the start */
    if (queryParts.length > 0) {
      url = url + '?' + queryParts.join('&');
    }
  }

  /* Send the browser to the new URL */
  window.location.href = url;
}


/* ============================================================
   6. HELPER — getUrlParam()
   Reads a value from the current page's URL query string.

   Example URL: board.html?boardId=123&view=list
   getUrlParam('boardId') returns '123'
   getUrlParam('view')    returns 'list'
   getUrlParam('missing') returns null
   ============================================================ */

function getUrlParam(paramName) {

  /*
    window.location.search gives the query string part of the URL.
    Example: '?boardId=123&view=list'
    URLSearchParams is a built-in browser tool that parses it.
  */
  var urlParams = new URLSearchParams(window.location.search);

  /*
    .get() returns the value for that key, or null if not found.
  */
  return urlParams.get(paramName);
}


/* ============================================================
   7. CORE FUNCTION — routeGuard()
   This is the MAIN function. Call it at the top of every page.

   It checks:
   1. What page are we on?
   2. Is the user logged in?
   3. Are they allowed to be on this page?
   4. If not, where should they go?

   Usage — add this to the top of every page's script:
   routeGuard();
   ============================================================ */

function routeGuard() {

  /* Find out which page we are currently on */
  var currentPage = getCurrentPage();

  /* Check if the user is logged in */
  var loggedIn = isLoggedIn();

  /* Get the user's role (admin or member) */
  var role = getUserRole();

  /* ---- CASE 1: User is NOT logged in ---- */
  if (!loggedIn) {

    /*
      If they are trying to visit a PROTECTED page,
      they must log in first. Send them to login.
    */
    if (PROTECTED_PAGES.indexOf(currentPage) !== -1) {
      /*
        Save the page they were trying to visit.
        After login, we can send them there automatically.
      */
      localStorage.setItem('redirectAfterLogin', window.location.href);

      /* Send to login page */
      navigateTo('login');
      return; /* Stop — don't run any more code below */
    }

    /*
      They are on a public page (login/register) and not
      logged in — that is perfectly fine. Let them stay.
    */
    return;
  }

  /* ---- CASE 2: User IS logged in ---- */
  if (loggedIn) {

    /*
      If a logged-in user visits login or register page,
      they don't need to be there — send them to home.
    */
    if (PUBLIC_PAGES.indexOf(currentPage) !== -1 && currentPage !== 'index') {
      navigateTo('home');
      return;
    }

    /*
      If they are trying to visit the admin page,
      check that they actually have the admin role.
    */
    if (currentPage === 'admin' && role !== 'admin') {
      /* Not an admin — send them back to home */
      navigateTo('home');
      return;
    }

    /*
      Everything checks out — user is logged in and
      allowed on this page. Let them stay.
    */
    return;
  }
}


/* ============================================================
   8. FUNCTION — updatePageTitle()
   Updates the browser tab title based on the current page.
   Called once when any page loads.
   ============================================================ */

function updatePageTitle(customTitle) {

  if (customTitle) {
    /* If a custom title was provided, use it directly */
    document.title = customTitle;
    return;
  }

  /* Otherwise look up the title from our PAGES map */
  var currentPage = getCurrentPage();
  var page = PAGES[currentPage];

  if (page && page.title) {
    document.title = page.title;
  } else {
    document.title = 'TaskFlow'; /* Fallback title */
  }
}


/* ============================================================
   9. FUNCTION — redirectAfterLogin()
   After a successful login, checks if the user was trying
   to visit a specific page before being sent to login.
   If yes, send them there. If no, send them to home.
   ============================================================ */

function redirectAfterLogin() {

  /*
    Check if we saved a redirect URL before login.
    This was set in routeGuard() when a logged-out user
    tried to visit a protected page.
  */
  var savedRedirect = localStorage.getItem('redirectAfterLogin');

  if (savedRedirect) {
    /* Clear the saved redirect so it doesn't get used again */
    localStorage.removeItem('redirectAfterLogin');

    /* Send them to the page they originally wanted */
    window.location.href = savedRedirect;

  } else {
    /* No saved redirect — just go to the home page */
    navigateTo('home');
  }
}


/* ============================================================
   10. FUNCTION — logoutUser()
   Clears all saved user data and sends to login page.
   Called when the user clicks the Logout button.
   ============================================================ */

function logoutUser() {

  /*
    If api.js is loaded, use the proper API logout function
    which also tells the server to invalidate the token.
  */
  if (typeof apiLogout === 'function') {
    apiLogout(function() {
      /* apiLogout already redirects to login.html */
    });
    return;
  }

  /*
    If api.js is not available, do a simple local logout:
    just clear the storage and redirect manually.
  */
  localStorage.removeItem('authToken');
  localStorage.removeItem('userData');
  localStorage.removeItem('redirectAfterLogin');

  navigateTo('login');
}


/* ============================================================
   11. FUNCTION — initNavbar()
   Sets up the navbar on any page that has one.
   - Fills in the user's name/initials in the avatar
   - Sets up the dropdown menu open/close behaviour
   - Sets up the logout button
   - Sets up the mobile hamburger menu

   Call this on every page that shows the navbar:
   initNavbar();
   ============================================================ */

function initNavbar() {

  /* --- Fill in user avatar initials --- */
  var avatarEl = document.querySelector('.navbar-avatar');

  if (avatarEl) {
    var userData = localStorage.getItem('userData');

    if (userData) {
      try {
        var user = JSON.parse(userData);

        if (user.avatar) {
          /*
            User has a profile picture — show it as an image.
            We create an <img> tag inside the avatar circle.
          */
          avatarEl.innerHTML = '<img src="' + user.avatar + '" alt="Avatar">';

        } else if (user.name) {
          /*
            No profile picture — show their initials instead.
            Example: 'John Doe' → 'JD'
            split(' ')  breaks name into ['John', 'Doe']
            map(...)    takes first letter of each word
            join('')    joins them: 'JD'
          */
          var initials = user.name
            .split(' ')
            .map(function(word) { return word[0]; })
            .join('')
            .substring(0, 2)  /* Maximum 2 letters */
            .toUpperCase();   /* Make them capitals */

          avatarEl.textContent = initials;
        }

      } catch (e) {
        /* If JSON.parse fails, just show a default icon */
        avatarEl.textContent = '?';
      }
    }
  }

  /* --- Fill in dropdown user info --- */
  var dropdownNameEl  = document.querySelector('.navbar-dropdown-name');
  var dropdownEmailEl = document.querySelector('.navbar-dropdown-email');

  if (dropdownNameEl || dropdownEmailEl) {
    var savedData = localStorage.getItem('userData');

    if (savedData) {
      try {
        var currentUser = JSON.parse(savedData);

        if (dropdownNameEl && currentUser.name) {
          dropdownNameEl.textContent = currentUser.name;
        }

        if (dropdownEmailEl && currentUser.email) {
          dropdownEmailEl.textContent = currentUser.email;
        }

      } catch (e) { /* Silently fail */ }
    }
  }

  /* --- Dropdown open/close on avatar click --- */
  var dropdown   = document.querySelector('.navbar-dropdown');
  var avatarBtn  = document.querySelector('.navbar-avatar');

  if (avatarBtn && dropdown) {

    /* Toggle dropdown open/closed when avatar is clicked */
    avatarBtn.addEventListener('click', function(event) {
      /*
        stopPropagation stops the click from "bubbling up"
        to the document click listener below.
        Without this, clicking avatar would open AND
        immediately close the dropdown.
      */
      event.stopPropagation();
      dropdown.classList.toggle('hidden');
    });

    /*
      Close the dropdown if the user clicks ANYWHERE
      else on the page (outside the dropdown).
    */
    document.addEventListener('click', function() {
      if (!dropdown.classList.contains('hidden')) {
        dropdown.classList.add('hidden');
      }
    });

    /*
      Stop clicks INSIDE the dropdown from closing it.
    */
    dropdown.addEventListener('click', function(event) {
      event.stopPropagation();
    });
  }

  /* --- Logout button inside dropdown --- */
  var logoutBtn = document.querySelector('.navbar-logout-btn');

  if (logoutBtn) {
    logoutBtn.addEventListener('click', function() {
      logoutUser();
    });
  }

  /* --- Mobile hamburger menu toggle --- */
  var hamburgerBtn  = document.querySelector('.navbar-hamburger');
  var mobileMenu    = document.querySelector('.navbar-mobile-menu');

  if (hamburgerBtn && mobileMenu) {

    hamburgerBtn.addEventListener('click', function() {
      /*
        Toggle the 'open' class on the mobile menu.
        In navbar.css: .navbar-mobile-menu.open { display: block; }
      */
      mobileMenu.classList.toggle('open');
    });
  }

  /* --- Navbar search functionality --- */
  var searchInput = document.querySelector('.navbar-search input');

  if (searchInput) {
    searchInput.addEventListener('keydown', function(event) {
      /*
        When the user presses Enter in the search box,
        take them to the home page with their search term.
        key === 'Enter' checks if the Enter key was pressed.
      */
      if (event.key === 'Enter') {
        var searchTerm = searchInput.value.trim();

        if (searchTerm) {
          navigateTo('home', { search: searchTerm });
        }
      }
    });
  }
}


/* ============================================================
   12. FUNCTION — showNotificationBadge()
   Shows or hides the red dot on the notification bell
   based on whether the user has unread notifications.

   - count : number of unread notifications
   ============================================================ */

function showNotificationBadge(count) {

  var badge = document.querySelector('.navbar-badge');

  if (!badge) return; /* Badge element not found — stop */

  if (count && count > 0) {
    /* Show the red dot */
    badge.style.display = 'block';
  } else {
    /* Hide the red dot */
    badge.style.display = 'none';
  }
}


/* ============================================================
   13. AUTO-RUN SECTION
   This code runs automatically as soon as router.js loads.
   It sets the page title for the current page.
   ============================================================ */

/*
  window.addEventListener('DOMContentLoaded', ...) waits until
  the full HTML page has finished loading before running code.
  This is important — we can't interact with HTML elements
  until they exist on the page.
*/
window.addEventListener('DOMContentLoaded', function() {

  /* Automatically set the browser tab title */
  updatePageTitle();

});