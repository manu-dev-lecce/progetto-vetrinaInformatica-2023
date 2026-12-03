require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;
const distDir = path.join(__dirname, '../app/dist/app');

// Middleware per consentire la comunicazione con il front-end (CORS + JSON)
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || 'http://localhost:4200');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});
app.use(express.json());
app.use(express.static(distDir));

// Configura il trasportatore Nodemailer (sostituisci con le tue informazioni)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Definisci la rotta per l'invio delle email
app.post('/invia-email', (req, res) => {
  const { email, oggetto, testo } = req.body || {};
  if (!email || typeof email !== 'string' || !testo || typeof testo !== 'string') {
    return res.status(400).json({ error: 'Email e messaggio sono obbligatori.' });
  }
  if (testo.length > 1000) {
    return res.status(400).json({ error: 'Il messaggio supera la lunghezza massima consentita.' });
  }

  // Rimuovi i caratteri speciali dal testo utilizzando una regex
  const testoPulito = testo.replace(/[^\w\s.,!?'"()]+/g, '');

  const mailOptions = {
    from: email,
    to: process.env.EMAIL_USER,
    subject: typeof oggetto === 'string' && oggetto.trim() ? oggetto.trim() : 'Nuovo messaggio dal sito',
    text: testoPulito,
  };

  transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
      console.error('Errore durante l\'invio dell\'email:', error);
      return res.status(500).json({ error: 'Errore durante l\'invio dell\'email.' });
    }

    res.status(200).json({ message: 'Email inviata con successo', response: info.response });
  });
});

// Route per gestire il routing di Angular
app.get('*', (req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

// Avvia il server sulla porta specificata
app.listen(port, () => {
  console.log(`Server in ascolto sulla porta ${port}`);
});
