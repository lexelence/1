# Telegram Task Bot for Google Sheets

This is a Telegram bot that creates and manages tasks based on messages in a group chat. It uses a Google Sheet as a database to store tasks and assignees.

## Features

- **Task Creation**: Creates a task when a user is mentioned (`@username`) in a group message. The user must be in the `Assignees` list.
- **Task Closure**: Closes a task using the `/done <ID>` command.
- **Notifications**:
    - Notifies the group when a task is created.
    - Sends a direct message to the assignee with task details.
- **Google Sheets Integration**: All tasks and assignees are managed in a single Google Sheet document.
- **Webhook Support**: Designed to run via webhooks for efficient updates.

## Project Structure

```
.
├── src/
│   ├── index.ts        # Main bot logic, message handlers
│   ├── config.ts       # Environment variable loading and validation
│   └── sheets.ts       # Google Sheets API integration service
├── .env.example      # Example environment variables
├── .gitignore        # Git ignore file
├── package.json      # Project dependencies
└── tsconfig.json     # TypeScript configuration
```

## Setup and Installation

1.  **Clone the repository:**
    ```bash
    git clone <repository_url>
    cd <repository_directory>
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Create a `.env` file:**
    Copy the `.env.example` file to a new file named `.env` and fill in the required values.
    ```bash
    cp .env.example .env
    ```

## Configuration

The bot is configured using environment variables defined in the `.env` file.

-   `TELEGRAM_BOT_TOKEN`: Your Telegram bot token from BotFather.
-   `WEBHOOK_URL`: The publicly accessible URL for your webhook (e.g., `https://your-domain.com`). The bot will listen on `/telegraf/<bot_token>`.
-   `WEBHOOK_SECRET`: A secret token to secure your webhook.
-   `GOOGLE_SHEET_ID`: The ID of the Google Sheet you want to use. You can find this in the sheet's URL.
-   `GOOGLE_SERVICE_ACCOUNT_EMAIL`: The email address of your Google Cloud service account.
-   `GOOGLE_PRIVATE_KEY`: The private key for your Google Cloud service account. Remember to format it correctly in the `.env` file (replace newlines with `\n`).

## Google Sheets Setup

You need to create a Google Sheet with two separate sheets named `Tasks` and `Assignees`.

### `Assignees` Sheet

This sheet contains the list of users who can be assigned tasks.

| Username | ChatID |
| :--- | :--- |
| `testuser` | `123456789` |
| `anotheruser` | `987654321` |

-   **Username**: The Telegram `@username` of the user (without the `@`).
-   **ChatID**: The user's numerical Telegram Chat ID. The bot needs this to send direct messages. A user can get their Chat ID by messaging a bot like `@userinfobot`.

### `Tasks` Sheet

This sheet will be automatically populated by the bot when tasks are created.

| ID | Assignee | TaskText | Status | CreatedAt | MessageLink |
| :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | |

-   **ID**: Unique identifier for the task (e.g., `1672531200000-123`).
-   **Assignee**: The `@username` of the assigned user.
-   **TaskText**: The full text of the message that created the task.
-   **Status**: `New` or `Completed`.
-   **CreatedAt**: The ISO 8601 timestamp of when the task was created.
-   **MessageLink**: A direct link to the message in the group chat (if available).

## Running the Bot

1.  **Build the TypeScript code:**
    ```bash
    npm run build
    ```

2.  **Run the bot:**
    ```bash
    npm start
    ```

The bot will start and register its webhook with Telegram. For local development, you can create `dev` scripts in `package.json` to use `ts-node` and `nodemon`.

### Example `package.json` scripts:
```json
"scripts": {
  "start": "node dist/index.js",
  "build": "tsc",
  "dev": "nodemon src/index.ts"
}
```

## A Note on Testing

Due to limitations in the execution environment, automated tests could not be set up. The code has been manually reviewed against the requirements, but a proper test suite should be implemented in a standard Node.js environment.
