# Live Concert Report App

<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

An all-in-one tool for live event professionals to manage concert details, equipment inventory, rack layouts, interconnection diagrams, stage plots, and attachments. This application provides a comprehensive solution for planning and executing live audio productions, leveraging AI for enhanced functionality and real-time collaboration.

## Features

*   **User Authentication:** Secure login with email/password and Google Sign-in, powered by Firebase Authentication.
*   **Project Management:** Create, select, delete, archive, and unarchive projects. Projects are stored and synchronized via Firebase Firestore.
*   **Role-Based Access Control:** Admin roles with specific permissions for project creation, modification, and deletion. Projects can be protected with access codes.
*   **Real-time Collaboration:** Real-time presence indicators and updates across different views, enabling seamless teamwork.
*   **Event Details:** Comprehensive management of event-specific information including name, location, dates (prep, load-in, show), team leads, and billing.
*   **Equipment Inventory:** Detailed tracking of audio equipment across various categories like microphones, cables, computers, rigging, and miscellaneous items.
*   **Interconnection Diagram:** A visual tool to design and manage signal flow diagrams with customizable shapes and arrows.
*   **Rack Builder:** Design and organize equipment racks with drag-and-drop functionality. Includes AI-powered suggestions for equipment placement and configuration.
*   **Attachments:** Link important documents such as floor plans, run-of-show, or input lists directly to projects.
*   **Stageplot Designer:** Create visual stage layouts, manage channel lists, and define subbox configurations. Features AI capabilities for generating stage plots from text descriptions.
*   **Personnel Management:** Track staff members, log their hours with a calendar view, and communicate via an integrated team chat.
*   **Incident Reporting:** Report and manage incidents with descriptions and image uploads.
*   **AI Project Summary:** Generate concise, professional summary reports of projects using AI, highlighting key aspects and recommendations.
*   **Data Export:** Export project data as JSON backups or custom PDF reports with selectable sections.
*   **Theming:** Switch between light and dark modes for optimal viewing comfort.
*   **Offline Support:** Utilizes a service worker for caching assets, providing basic offline capabilities.

## Technologies Used

*   **Frontend:** React, TypeScript, Tailwind CSS
*   **Build Tool:** Vite
*   **Backend/Database/Auth:** Firebase (Firestore, Authentication)
*   **AI:** Google GenAI SDK
*   **PDF Generation:** jspdf (client-side)
*   **State Management:** React Context API, custom `useHistoryState` hook for undo/redo functionality, `useDebounce` for optimized data saving.

## Run Locally

**Prerequisites:**

*   Node.js (LTS version recommended)
*   npm (Node Package Manager)

**Steps:**

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY_NAME.git
    cd YOUR_REPOSITORY_NAME
    ```
2.  **Install dependencies:**
    ```bash
    npm install
    ```
3.  **Set up Firebase:**
    *   Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com/).
    *   Enable Firestore and Authentication (Email/Password and Google Sign-in).
    *   Copy your Firebase project configuration.
    *   Update the `firebaseConfig` object in `src/firebase.ts` with your project's details.
    *   Deploy Firestore rules from `firestore.rules` to your Firebase project.
4.  **Configure Gemini API Key:**
    *   Obtain a Gemini API Key from [Google AI Studio](https://ai.google.dev/).
    *   Create a `.env.local` file in the root of your project (if it doesn't exist).
    *   Add your Gemini API key to the `.env.local` file:
        ```
        GEMINI_API_KEY=YOUR_GEMINI_API_KEY
        ```
5.  **Run the app:**
    ```bash
    npm run dev
    ```
    The application will typically open in your browser at `http://localhost:3000`.

## Deployment

This application is designed to be easily deployable to Firebase Hosting.

1.  **Install Firebase CLI:**
    ```bash
    npm install -g firebase-tools
    ```
2.  **Login to Firebase:**
    ```bash
    firebase login
    ```
3.  **Initialize Firebase in your project:**
    ```bash
    firebase init
    ```
    *   Select "Hosting" and "Firestore".
    *   Choose your Firebase project.
    *   For public directory, enter `dist`.
    *   Configure as a single-page app (rewrite all URLs to `/index.html`).
    *   Set up automatic builds and deploys with GitHub (optional, but recommended).
4.  **Build the application for production:**
    ```bash
    npm run build
    ```
5.  **Deploy to Firebase Hosting:**
    ```bash
    firebase deploy --only hosting
    ```

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.