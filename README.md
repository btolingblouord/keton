
# keton

*A personal space for the films you watch, love, and remember.*

Keton is a minimalist movie diary website where users can discover films, track their watch history, rate movies, write reviews, and organize their personal collections.

Inspired by film journaling platforms, Keton combines a dark, gothic-inspired design with an interactive movie-tracking experience.

## Live Website

[Visit Keton](https://keton-t332.netlify.app/)

## Preview

![Keton Homepage](screenshots/01-home.png)

## Features

- Discover trending, currently playing, and top-rated movies
- Search for films using the TMDB API
- Add films to a personal collection
- Rate films from one to five stars
- Write and edit movie reviews
- Keep a personal film diary
- View recent activity
- Create and manage a watchlist
- Save favorite films and select a Top Four
- Customize profile information and profile picture
- Store personal data using browser LocalStorage

## CRUD Operations

Keton demonstrates the four basic CRUD operations required for the JavaScript Web Development project.

| Operation | Example |
| --- | --- |
| Create | Add films to a personal collection |
| Read | Display and browse saved films |
| Update | Edit film ratings, reviews, and profile details |
| Delete | Remove films from the collection |

## Technologies Used

- React
- JavaScript
- Vite
- Tailwind CSS
- TMDB API
- LocalStorage
- Git and GitHub
- Netlify

## Installation

1. Clone the repository:

    git clone https://github.com/btolingblouord/keton.git

2. Open the project folder:

    cd keton

3. Install dependencies:

    npm install

4. Create a `.env.local` file and add your TMDB API key:

    VITE_TMDB_API_KEY=your_tmdb_api_key

5. Start the development server:

    npm run dev

## Data Storage

Keton uses browser LocalStorage to save personal movie collections, ratings, reviews, diary entries, favorites, and profile information.

Data is stored locally in the user's browser. No account or backend database is required.

## Movie Information

Film information and posters are provided by [The Movie Database (TMDB)](https://www.themoviedb.org/).

This product uses the TMDB API but is not endorsed or certified by TMDB.

## About the Project

Developed as part of a JavaScript Web Development course project.

The project demonstrates React development, component-based interfaces, CRUD operations, CSS styling, API integration, LocalStorage, and deployment with GitHub and Netlify.
