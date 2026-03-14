# Birori Honorine Portfolio

A professional full-stack developer portfolio with frontend and backend.

## Features

- **Frontend**: Modern, responsive website with dark mode
- **Backend**: Node.js/Express API
- **Contact Form**: Backend processing with file storage
- **Live Chat**: API-powered chatbot responses
- **Multi-page**: Home, Projects, About, Skills, Contact

## Quick Start

### Install Dependencies
```bash
npm install
```

### Start the Server
```bash
npm start
```

The portfolio will be available at: **http://localhost:3000**

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/portfolio` | GET | Get portfolio data |
| `/api/contact` | POST | Submit contact form |
| `/api/chat` | POST | Chat with bot |

## Project Structure

```
├── index.html          # Homepage
├── projects.html       # Projects page
├── about.html          # About page
├── skills.html         # Skills page
├── contact.html        # Contact page
├── server.js          # Backend server
├── package.json       # Dependencies
├── images/            # Portfolio images
└── data/              # Stored contacts
```

## Contact Form

When someone submits the contact form:
1. Data is stored in memory
2. Saved to `data/contacts.txt`
3. Console logs the submission

## Chat Bot

The chat widget connects to `/api/chat` endpoint which provides smart responses about:
- Projects
- Skills/Technologies
- Contact information
- Pricing

## Customization

1. Replace `images/profile.jpg` with your photo
2. Update contact email in `server.js`
3. Modify portfolio data in the API endpoints
4. Add your real project screenshots

## Production Deployment

For production:
- Use environment variables for sensitive data
- Add authentication for admin routes
- Use a database (MongoDB/PostgreSQL)
- Set up email service (Nodemailer/SendGrid)
- Use PM2 for process management
