import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fetch from 'node-fetch';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Recréer __dirname dans un module ES
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Créer le dossier uploads s'il n'existe pas
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(UploadsDir, { recursive: true });
}

// Pour accéder aux fichiers uploadés depuis le front
app.use('/uploads', express.static(uploadsDir));

// Config multer pour gérer plusieurs types de fichiers
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const prefix = file.fieldname === 'photo' ? 'photo' : 'logo';
    const filename = `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, filename);
  }
});

const upload = multer({ 
  storage,
  limits: { 
    fileSize: 10 * 1024 * 1024, // 10MB max
    files: 2 // Maximum 2 fichiers
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Type de fichier non autorisé: ${file.mimetype}. Formats acceptés: JPG, PNG, GIF, WEBP`), false);
    }
  }
});

// Fonction pour construire un prompt détaillé
function buildPrompt(data, photoUrl, logoUrl) {
  const {
    nom, prénom, métier, entreprise, email, téléphone, 
    site_web, adresse, linkedin, styleTexte, 
    couleur_principale, couleur_secondaire, disposition
  } = data;

  return `
Génère une carte de visite HTML complète, professionnelle et responsive avec les spécifications suivantes :

INFORMATIONS PERSONNELLES:
- Nom complet : ${prénom} ${nom}
- Métier/Titre : ${métier}
- Entreprise : ${entreprise || 'Indépendant'}

CONTACT:
- Email : ${email || ''}
- Téléphone : ${téléphone || ''}
- Site web : ${site_web || ''}
- LinkedIn : ${linkedin || ''}
- Adresse : ${adresse || ''}

DESIGN:
- Style demandé : ${styleTexte || 'professionnel'}
- Couleur principale : ${couleur_principale}
- Couleur secondaire : ${couleur_secondaire}
- Disposition : ${disposition}
- Photo personnelle : ${photoUrl ? `URL: ${photoUrl}` : 'Aucune'}
- Logo entreprise : ${logoUrl ? `URL: ${logoUrl}` : 'Aucun'}

INSTRUCTIONS TECHNIQUES:
1. Crée un HTML complet avec CSS intégré
2. Design responsive (mobile-first)
3. Utilise les couleurs spécifiées
4. Intègre les images si fournies :
   - Photo : format rond ou carré selon le style, taille optimisée
   - Logo : discret, bien positionné selon la disposition
5. Applique la disposition choisie :
   - horizontal : layout classique left-right
   - vertical : layout top-bottom
   - moderne : design asymétrique avec éléments décalés
   - minimal : centré, beaucoup d'espace blanc
6. Ajoute des icônes Font Awesome pour les contacts
7. Inclus des effets visuels subtils (ombres, hover, gradients)
8. Assure-toi que c'est imprimable (format carte standard)
9. Utilise une typography moderne et lisible

CONTRAINTES:
- Retourne UNIQUEMENT le code HTML complet
- Pas de commentaires dans le code
- CSS intégré dans des balises <style>
- Compatible tous navigateurs
- Taille optimisée pour impression (85mm x 55mm)

Crée maintenant la carte de visite :
`;
}

app.post('/api/generate', (req, res) => {
  // Middleware de gestion des erreurs Multer
  upload.fields([
    { name: 'photo', maxCount: 1 },
    { name: 'logo', maxCount: 1 }
  ])(req, res, async (err) => {
    if (err) {
      console.error('❌ Erreur Multer:', err.message);
      
      let errorMessage = 'Erreur lors du traitement des fichiers';
      if (err.code === 'LIMIT_FILE_SIZE') {
        errorMessage = 'Fichier trop volumineux (max 10MB)';
      } else if (err.code === 'LIMIT_FILE_COUNT') {
        errorMessage = 'Trop de fichiers (max 2)';
      } else if (err.message.includes('Type de fichier')) {
        errorMessage = err.message;
      }
      
      const errorHtml = `
<div style="
  padding: 20px;
  border: 2px solid #ef4444;
  border-radius: 12px;
  background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%);
  color: #dc2626;
  font-family: 'Inter', Arial, sans-serif;
  text-align: center;
  margin: 20px;
  box-shadow: 0 4px 15px rgba(239, 68, 68, 0.2);
">
  <div style="font-size: 48px; margin-bottom: 10px;">⚠️</div>
  <h3 style="margin: 0 0 10px 0; font-size: 1.2rem;">Erreur de fichier</h3>
  <p style="margin: 0; font-weight: 500;">${errorMessage}</p>
  <p style="margin: 10px 0 0 0; font-size: 0.9rem; opacity: 0.8;">
    Formats acceptés: JPG, PNG, GIF, WEBP (max 10MB)
  </p>
</div>`;
      
      return res.status(400).json({ 
        generated_html: errorHtml,
        error: errorMessage,
        success: false
      });
    }

    try {
      console.log('📥 Données reçues:', req.body);
      console.log('📷 Fichiers reçus:', req.files);

      // Normaliser les noms de champs (problème d'encodage)
      const normalizeData = (data) => {
        const normalized = {};
        for (const [key, value] of Object.entries(data)) {
          let normalizedKey = key
            .replace('prÃ©nom', 'prénom')
            .replace('mÃ©tier', 'métier')  
            .replace('tÃ©lÃ©phone', 'téléphone');
          normalized[normalizedKey] = value;
        }
        return normalized;
      };

      const formData = normalizeData(req.body);
      console.log('📋 Données normalisées:', formData);

      // Construction des URLs des images
      let photoUrl = null;
      let logoUrl = null;

      if (req.files?.photo && req.files.photo[0] && formData.inclure_photo !== 'false') {
        photoUrl = `http://localhost:3001/uploads/${req.files.photo[0].filename}`;
        console.log('✅ Photo détectée:', photoUrl);
      }

      if (req.files?.logo && req.files.logo[0] && formData.inclure_logo !== 'false') {
        logoUrl = `http://localhost:3001/uploads/${req.files.logo[0].filename}`;
        console.log('✅ Logo détecté:', logoUrl);
      }

      console.log('🖼️ Photo finale URL:', photoUrl);
      console.log('🏢 Logo finale URL:', logoUrl);

      // Validation des données essentielles
      if (!formData.nom || !formData.métier) {
        return res.status(400).json({ 
          error: 'Nom et métier sont obligatoires',
          generated_html: '<div style="padding:20px;color:red;">❌ Erreur: Nom et métier requis</div>'
        });
      }

      const prompt = buildPrompt(formData, photoUrl, logoUrl);
      console.log('🤖 Envoi du prompt à l\'API xAI...');

      // Appel à l'API xAI
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // Timeout de 10s
      const response = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.XAI_API_KEY}`
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'grok-4-latest', // Utilise grok-4-latest
          messages: [
            {
              role: 'system',
              content: 'You are Grok, a helpful AI assistant designed to generate accurate and concise HTML code for business cards.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          stream: false,
          temperature: 0.7,
          top_p: 0.9,
          max_tokens: 1000 // Réduit pour optimiser la vitesse
        })
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.code === 'Some resource has been exhausted') {
          throw new Error('API credits exhausted. Please purchase more credits or raise your spending limit in the xAI Console at https://console.x.ai.');
        }
        throw new Error(`xAI API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (!data.choices || !data.choices[0]?.message?.content) {
        throw new Error('Réponse vide de l\'API xAI');
      }

      console.log('✅ Carte générée avec succès');

      // Nettoyer la réponse
      let cleanHtml = data.choices[0].message.content.trim();
      
      // S'assurer que c'est du HTML valide
      if (!cleanHtml.includes('<!DOCTYPE') && !cleanHtml.includes('<html')) {
        cleanHtml = `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Carte de visite - ${formData.prénom || ''} ${formData.nom}</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>
${cleanHtml}
</body>
</html>`;
      }

      res.json({ 
        generated_html: cleanHtml,
        success: true,
        photo_url: photoUrl,
        logo_url: logoUrl,
        debug_info: {
          files_received: req.files ? Object.keys(req.files) : [],
          inclure_photo: formData.inclure_photo,
          inclure_logo: formData.inclure_logo
        }
      });

    } catch (err) {
      console.error('❌ Erreur lors de la génération:', err.message);
      
      const errorHtml = `
<div style="
  padding: 20px;
  border: 2px dashed #ef4444;
  border-radius: 8px;
  background: #fef2f2;
  color: #dc2626;
  font-family: Arial, sans-serif;
  text-align: center;
  margin: 20px;
">
  <h3>❌ Erreur de génération</h3>
  <p><strong>Détails:</strong> ${err.message}</p>
  <p><em>Vérifiez votre clé API xAI et l'accès à l'API sur https://api.x.ai</em></p>
</div>`;

      res.status(500).json({ 
        generated_html: errorHtml,
        error: err.message,
        success: false
      });
    }
  });
});

// Route de test pour vérifier la connexion xAI
app.get('/api/test-xai', async (req, res) => {
  try {
    const response = await fetch('https://api.x.ai/v1/models', {
      headers: {
        'Authorization': `Bearer ${process.env.XAI_API_KEY}`
      }
    });
    const data = await response.json();
    res.json({ 
      status: 'OK', 
      models: data.models || [],
      api_url: 'https://api.x.ai/v1'
    });
  } catch (err) {
    res.status(500).json({ 
      status: 'ERROR', 
      message: err.message,
      api_url: 'https://api.x.ai/v1'
    });
  }
});

// Route pour lister les fichiers uploadés
app.get('/api/uploads', (req, res) => {
  try {
    const files = fs.readdirSync(uploadsDir);
    res.json({ files });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`✅ Backend en écoute sur http://localhost:${PORT}`);
  console.log(`🔗 xAI API configurée: https://api.x.ai/v1`);
  console.log(`📁 Dossier uploads: ${uploadsDir}`);
});
