import React, { useState } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [form, setForm] = useState({
    nom: '',
    prénom: '',
    métier: '',
    entreprise: '',
    email: '',
    téléphone: '',
    site_web: '',
    adresse: '',
    linkedin: '',
    styleTexte: '',
    couleur_principale: '#2563eb',
    couleur_secondaire: '#64748b',
    disposition: 'horizontal', // horizontal, vertical, moderne
    inclure_photo: false,
    inclure_logo: false
  });
  
  const [photoFile, setPhotoFile] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [generatedHtml, setGeneratedHtml] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ 
      ...form, 
      [name]: type === 'checkbox' ? checked : value 
    });
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Vérification de la taille (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        alert('⚠️ Fichier trop volumineux ! Taille maximum: 10MB');
        e.target.value = '';
        return;
      }
      
      // Vérification du type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        alert('⚠️ Format non supporté ! Formats acceptés: JPG, PNG, GIF, WEBP');
        e.target.value = '';
        return;
      }
      
      setPhotoFile(file);
      // Auto-cocher la case si un fichier est sélectionné
      setForm(prev => ({ ...prev, inclure_photo: true }));
    } else {
      setPhotoFile(null);
      setForm(prev => ({ ...prev, inclure_photo: false }));
    }
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Vérification de la taille (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        alert('⚠️ Fichier trop volumineux ! Taille maximum: 10MB');
        e.target.value = '';
        return;
      }
      
      // Vérification du type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        alert('⚠️ Format non supporté ! Formats acceptés: JPG, PNG, GIF, WEBP');
        e.target.value = '';
        return;
      }
      
      setLogoFile(file);
      // Auto-cocher la case si un fichier est sélectionné
      setForm(prev => ({ ...prev, inclure_logo: true }));
    } else {
      setLogoFile(null);
      setForm(prev => ({ ...prev, inclure_logo: false }));
    }
  };

  const generateCard = async () => {
    if (!form.nom || !form.métier) {
      alert('Veuillez remplir au moins le nom et le métier');
      return;
    }

    // Vérification de cohérence entre fichiers et cases cochées
    if (form.inclure_photo && !photoFile) {
      alert('⚠️ Vous avez coché "Inclure une photo" mais aucune photo n\'est sélectionnée');
      return;
    }
    if (form.inclure_logo && !logoFile) {
      alert('⚠️ Vous avez coché "Inclure un logo" mais aucun logo n\'est sélectionné');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      
      // Ajouter tous les champs du formulaire
      for (const key in form) {
        formData.append(key, form[key]);
      }
      
      // Ajouter les fichiers SEULEMENT si les cases sont cochées ET les fichiers présents
      if (form.inclure_photo && photoFile) {
        formData.append('photo', photoFile);
        console.log('📷 Photo ajoutée au FormData:', photoFile.name);
      }
      if (form.inclure_logo && logoFile) {
        formData.append('logo', logoFile);
        console.log('🏢 Logo ajouté au FormData:', logoFile.name);
      }

      console.log('📤 Envoi des données...');
      const response = await axios.post('/api/generate', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (response.data.success) {
        setGeneratedHtml(response.data.generated_html);
        console.log('✅ Carte générée avec succès');
        if (response.data.debug_info) {
          console.log('🐛 Debug info:', response.data.debug_info);
        }
      } else {
        setGeneratedHtml(response.data.generated_html);
        console.error('❌ Erreur serveur:', response.data.error);
      }
    } catch (err) {
      console.error('❌ Erreur réseau:', err);
      if (err.response?.data?.generated_html) {
        setGeneratedHtml(err.response.data.generated_html);
      } else {
        alert('Erreur lors de la génération de la carte: ' + (err.response?.data?.error || err.message));
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({
      nom: '',
      prénom: '',
      métier: '',
      entreprise: '',
      email: '',
      téléphone: '',
      site_web: '',
      adresse: '',
      linkedin: '',
      styleTexte: '',
      couleur_principale: '#2563eb',
      couleur_secondaire: '#64748b',
      disposition: 'horizontal',
      inclure_photo: false,
      inclure_logo: false
    });
    setPhotoFile(null);
    setLogoFile(null);
    setGeneratedHtml('');
  };

  return (
    <div className="container">
      <h1>🎨 Générateur de Carte de Visite IA Pro</h1>

      <div className="form">
        <div className="form-section">
          <h3>👤 Informations personnelles</h3>
          <div className="input-group">
            <input 
              name="prénom" 
              placeholder="Prénom" 
              value={form.prénom} 
              onChange={handleChange} 
            />
            <input 
              name="nom" 
              placeholder="Nom *" 
              value={form.nom} 
              onChange={handleChange} 
              required
            />
          </div>
          
          <input 
            name="métier" 
            placeholder="Métier/Titre *" 
            value={form.métier} 
            onChange={handleChange} 
            required
          />
          
          <input 
            name="entreprise" 
            placeholder="Entreprise" 
            value={form.entreprise} 
            onChange={handleChange} 
          />
        </div>

        <div className="form-section">
          <h3>📞 Contact</h3>
          <input 
            name="email" 
            type="email"
            placeholder="Email" 
            value={form.email} 
            onChange={handleChange} 
          />
          
          <input 
            name="téléphone" 
            placeholder="Téléphone" 
            value={form.téléphone} 
            onChange={handleChange} 
          />
          
          <input 
            name="site_web" 
            placeholder="Site web" 
            value={form.site_web} 
            onChange={handleChange} 
          />
          
          <input 
            name="linkedin" 
            placeholder="LinkedIn (URL)" 
            value={form.linkedin} 
            onChange={handleChange} 
          />
          
          <textarea 
            name="adresse" 
            placeholder="Adresse" 
            value={form.adresse} 
            onChange={handleChange}
            rows="2"
          />
        </div>

        <div className="form-section">
          <h3>🎨 Style et apparence</h3>
          <input 
            name="styleTexte" 
            placeholder="Style désiré (ex: moderne, élégant, minimaliste, créatif...)" 
            value={form.styleTexte} 
            onChange={handleChange} 
          />
          
          <div className="input-group">
            <div className="color-input">
              <label>Couleur principale:</label>
              <input 
                name="couleur_principale" 
                type="color"
                value={form.couleur_principale} 
                onChange={handleChange} 
              />
            </div>
            
            <div className="color-input">
              <label>Couleur secondaire:</label>
              <input 
                name="couleur_secondaire" 
                type="color"
                value={form.couleur_secondaire} 
                onChange={handleChange} 
              />
            </div>
          </div>
          
          <div className="select-group">
            <label>Disposition:</label>
            <select name="disposition" value={form.disposition} onChange={handleChange}>
              <option value="horizontal">Horizontale classique</option>
              <option value="vertical">Verticale</option>
              <option value="moderne">Moderne asymétrique</option>
              <option value="minimal">Minimaliste centré</option>
            </select>
          </div>
        </div>

        <div className="form-section">
          <h3>🖼️ Images</h3>
          <div className="checkbox-group">
            <label>
              <input 
                type="checkbox" 
                name="inclure_photo" 
                checked={form.inclure_photo} 
                onChange={handleChange} 
              />
              Inclure une photo personnelle
            </label>
          </div>
          
          {form.inclure_photo && (
            <div className="file-input">
              <label>Photo personnelle:</label>
              <input 
                type="file" 
                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp" 
                onChange={handlePhotoChange} 
              />
              {photoFile && (
                <div className="file-preview">
                  <span className="file-name">📷 {photoFile.name}</span>
                  <span className="file-size">({(photoFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                </div>
              )}
              <small style={{color: '#6b7280', fontSize: '0.8rem'}}>
                Formats: JPG, PNG, GIF, WEBP • Max: 10MB
              </small>
            </div>
          )}
          
          <div className="checkbox-group">
            <label>
              <input 
                type="checkbox" 
                name="inclure_logo" 
                checked={form.inclure_logo} 
                onChange={handleChange} 
              />
              Inclure le logo de l'entreprise
            </label>
          </div>
          
          {form.inclure_logo && (
            <div className="file-input">
              <label>Logo entreprise:</label>
              <input 
                type="file" 
                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp" 
                onChange={handleLogoChange} 
              />
              {logoFile && (
                <div className="file-preview">
                  <span className="file-name">🏢 {logoFile.name}</span>
                  <span className="file-size">({(logoFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                </div>
              )}
              <small style={{color: '#6b7280', fontSize: '0.8rem'}}>
                Formats: JPG, PNG, GIF, WEBP • Max: 10MB
              </small>
            </div>
          )}
        </div>

        <div className="button-group">
          <button onClick={generateCard} disabled={loading} className="generate-btn">
            {loading ? 'Génération en cours...' : '✨ Générer la carte'}
          </button>
          
          <button onClick={resetForm} className="reset-btn" type="button">
            🔄 Réinitialiser
          </button>
        </div>
      </div>

      {generatedHtml && (
        <div className="result-section">
          <h3>🎯 Aperçu de votre carte de visite</h3>
          <div className="result" dangerouslySetInnerHTML={{ __html: generatedHtml }} />
          
          <div className="result-actions">
            <button 
              onClick={() => navigator.clipboard.writeText(generatedHtml)}
              className="copy-btn"
            >
              📋 Copier le code HTML
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
