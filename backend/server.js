const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Serve static files from parent directory (frontend)
app.use(express.static(path.join(__dirname, '..')));

// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

// In-memory rate limiting (use Redis in production)
const rateLimitMap = new Map();
const RATE_LIMIT = 5;
const RATE_WINDOW = 60 * 1000;

function checkRateLimit(ip) {
    const now = Date.now();
    const record = rateLimitMap.get(ip);
    
    if (!record || now - record.timestamp > RATE_WINDOW) {
        rateLimitMap.set(ip, { timestamp: now, count: 1 });
        return true;
    }
    
    if (record.count >= RATE_LIMIT) {
        return false;
    }
    
    record.count++;
    return true;
}

// Email configuration
const emailConfig = {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || ''
    }
};

// Portfolio data
const portfolioData = {
    name: 'Birori Honorine',
    title: 'Full-Stack Developer',
    tagline: 'Building scalable web applications and clean code solutions',
    email: 'birori@example.com',
    phone: '+250 721 805 904',
    location: 'Rwanda',
    stats: {
        yearsExperience: '5+',
        projectsCompleted: '30+',
        happyClients: '20+',
        certifications: '10+'
    },
    skills: [
        'React', 'Vue.js', 'Node.js', 'Python', 'AWS', 'Docker', 'PostgreSQL', 'Git'
    ],
    services: [
        'Web Development',
        'Mobile Apps', 
        'Cloud Solutions',
        'Database Design',
        'API Development',
        'Performance Optimization'
    ],
    projects: [
        {
            id: 1,
            title: 'E-Commerce Platform',
            description: 'Full-featured online store with payment integration',
            technologies: ['React', 'Node.js', 'PostgreSQL', 'Stripe']
        },
        {
            id: 2,
            title: 'Analytics Dashboard',
            description: 'Real-time data visualization and reporting tool',
            technologies: ['Vue.js', 'D3.js', 'Python', 'AWS']
        },
        {
            id: 3,
            title: 'Task Management App',
            description: 'Collaborative project management solution',
            technologies: ['React', 'Firebase', 'Material UI']
        }
    ]
};

// Helper functions
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function sanitizeInput(input) {
    if (typeof input !== 'string') return '';
    return input.replace(/[<>]/g, '').trim().slice(0, 1000);
}

function loadContacts() {
    try {
        const filePath = path.join(dataDir, 'contacts.json');
        if (fs.existsSync(filePath)) {
            const data = fs.readFileSync(filePath, 'utf8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error('Error loading contacts:', error);
    }
    return [];
}

function saveContacts(contacts) {
    try {
        const filePath = path.join(dataDir, 'contacts.json');
        fs.writeFileSync(filePath, JSON.stringify(contacts, null, 2));
    } catch (error) {
        console.error('Error saving contacts:', error);
    }
}

// ==================== API ROUTES ====================

// Get portfolio data
app.get('/api/portfolio', (req, res) => {
    res.json({
        success: true,
        data: portfolioData
    });
});

// Get all projects
app.get('/api/projects', (req, res) => {
    res.json({
        success: true,
        data: portfolioData.projects
    });
});

// Get all skills
app.get('/api/skills', (req, res) => {
    res.json({
        success: true,
        data: portfolioData.skills
    });
});

// Submit contact form
app.post('/api/contact', async (req, res) => {
    const clientIp = req.ip || req.connection.remoteAddress;
    if (!checkRateLimit(clientIp)) {
        return res.status(429).json({ 
            success: false, 
            message: 'Too many requests. Please try again later.' 
        });
    }
    
    const { name, email, subject, message } = req.body;
    
    if (!name || !email || !message) {
        return res.status(400).json({ 
            success: false, 
            message: 'Please fill in all required fields (name, email, message)' 
        });
    }
    
    if (!validateEmail(email)) {
        return res.status(400).json({ 
            success: false, 
            message: 'Please provide a valid email address' 
        });
    }
    
    const contactEntry = {
        id: Date.now(),
        name: sanitizeInput(name),
        email: sanitizeInput(email),
        subject: sanitizeInput(subject || 'No subject'),
        message: sanitizeInput(message),
        timestamp: new Date().toISOString(),
        read: false
    };
    
    const contacts = loadContacts();
    contacts.unshift(contactEntry);
    saveContacts(contacts);
    
    console.log('New Contact Form Submission:');
    console.log(contactEntry);
    
    // Try to send email notification
    if (emailConfig.auth.user && emailConfig.auth.pass) {
        try {
            const nodemailer = require('nodemailer');
            const transporter = nodemailer.createTransport(emailConfig);
            
            await transporter.sendMail({
                from: emailConfig.auth.user,
                to: emailConfig.auth.user,
                subject: `New Contact: ${contactEntry.subject}`,
                text: `Name: ${contactEntry.name}\nEmail: ${contactEntry.email}\n\nMessage:\n${contactEntry.message}`
            });
            console.log('Email notification sent');
        } catch (error) {
            console.error('Email notification failed:', error.message);
        }
    }
    
    res.json({ 
        success: true, 
        message: 'Thank you for your message! I will get back to you soon.',
        contactId: contactEntry.id
    });
});

// Get all contacts (admin)
app.get('/api/admin/contacts', (req, res) => {
    const contacts = loadContacts();
    res.json({ success: true, data: contacts, total: contacts.length });
});

// Mark contact as read (admin)
app.patch('/api/admin/contacts/:id', (req, res) => {
    const { id } = req.params;
    const contacts = loadContacts();
    const index = contacts.findIndex(c => c.id === parseInt(id));
    
    if (index === -1) {
        return res.status(404).json({ success: false, message: 'Contact not found' });
    }
    
    contacts[index].read = true;
    saveContacts(contacts);
    
    res.json({ success: true, message: 'Contact marked as read' });
});

// Delete contact (admin)
app.delete('/api/admin/contacts/:id', (req, res) => {
    const { id } = req.params;
    let contacts = loadContacts();
    const initialLength = contacts.length;
    contacts = contacts.filter(c => c.id !== parseInt(id));
    
    if (contacts.length === initialLength) {
        return res.status(404).json({ success: false, message: 'Contact not found' });
    }
    
    saveContacts(contacts);
    res.json({ success: true, message: 'Contact deleted' });
});

// Chat API
app.post('/api/chat', (req, res) => {
    const clientIp = req.ip || req.connection.remoteAddress;
    if (!checkRateLimit(clientIp)) {
        return res.status(429).json({ 
            success: false, 
            message: 'Too many requests. Please wait a moment.' 
        });
    }
    
    const { message } = req.body;
    
    if (!message) {
        return res.status(400).json({ success: false, message: 'Message is required' });
    }
    
    const sanitizedMessage = sanitizeInput(message);
    const lowerMessage = sanitizedMessage.toLowerCase();
    
    let response = "Thanks for reaching out! For more details, please check my Projects or Skills page, or email me directly at birori@example.com";
    
    if (lowerMessage.includes('project') || lowerMessage.includes('work') || lowerMessage.includes('portfolio')) {
        response = "I have worked on various projects including E-Commerce platforms, Analytics Dashboards, Task Management Apps, and more. Check my Projects page for details!";
    } else if (lowerMessage.includes('skill') || lowerMessage.includes('technology') || lowerMessage.includes('tech') || lowerMessage.includes('stack')) {
        response = "My main skills include React, Vue.js, Node.js, Python, AWS, Docker, PostgreSQL, and more. Visit my Skills page for a complete list!";
    } else if (lowerMessage.includes('contact') || lowerMessage.includes('email') || lowerMessage.includes('reach') || lowerMessage.includes('phone')) {
        response = "You can email me at birori@example.com or call me at +250 721 805 904. I typically respond within 24 hours!";
    } else if (lowerMessage.includes('price') || lowerMessage.includes('cost') || lowerMessage.includes('quote') || lowerMessage.includes('budget')) {
        response = "Project pricing depends on scope and requirements. Please contact me with details about your project for a custom quote.";
    } else if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey')) {
        response = "Hello! Welcome to my portfolio. I'm Birori, a Full-Stack Developer. How can I help you today?";
    } else if (lowerMessage.includes('thank')) {
        response = "You're welcome! Feel free to ask if you have any more questions.";
    } else if (lowerMessage.includes('experience') || lowerMessage.includes('years')) {
        response = "I have over 5 years of experience in full-stack development, working with various clients on web and mobile applications.";
    } else if (lowerMessage.includes('location') || lowerMessage.includes('where') || lowerMessage.includes('based')) {
        response = "I'm based in Rwanda and available for remote work worldwide.";
    } else if (lowerMessage.includes('hire') || lowerMessage.includes('available') || lowerMessage.includes('job')) {
        response = "I'm available for freelance projects and full-time positions. Feel free to reach out!";
    }
    
    res.json({ success: true, response });
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Serve HTML pages from parent directory
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

app.get('/projects', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'projects.html'));
});

app.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'about.html'));
});

app.get('/skills', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'skills.html'));
});

app.get('/contact', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'contact.html'));
});

app.get('/cv', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'cv.html'));
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Page not found' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Server Error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
    console.log(`╔═══════════════════════════════════════════════════╗`);
    console.log(`║   Server running at http://localhost:${PORT}           ║`);
    console.log(`║   Portfolio: http://localhost:${PORT}                   ║`);
    console.log(`╚═══════════════════════════════════════════════════╝`);
});
