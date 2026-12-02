// ============================================================
// FITZONE EVOLUTION — Google Apps Script: Upload to Google Drive
// ============================================================
// Déployer en tant que Web App:
// 1. Créer un projet sur https://script.google.com
// 2. Coller ce code
// 3. Modifier FOLDER_ID ci-dessous avec l'ID de ton dossier Google Drive
// 4. Déployer > Nouvelle déploiement > Application Web
//    - Exécuter en tant que : Moi
//    - Qui peut accéder : Tout le monde (chaque envoi est contrôlé par le jeton de session, voir sessionValide)
// 5. Copier l'URL du déploiement
// Mise à jour : Déployer > Gérer les déploiements > crayon > Version : Nouvelle version (l'URL ne change pas).
// Les pages envoient `access_token` (jeton de session Supabase) avec chaque fichier.
// ============================================================

// ⚠️ REMPLACE PAR L'ID DE TON DOSSIER GOOGLE DRIVE
const FOLDER_ID = 'REMPLACER_PAR_TON_FOLDER_ID';

// Supabase : sert uniquement à vérifier que l'envoi vient d'une personne connectée à l'app.
// La clé sb_publishable_ est publique par conception (la même que dans les pages).
const SUPABASE_URL = 'https://wsrykmutyhjxdnhnyexl.supabase.co';
const SUPABASE_KEY = 'sb_publishable_e_FCHR17eNikXRpUKG6jmA_d4WbSai3';
const TAILLE_MAX = 50 * 1024 * 1024; // 50 Mo par fichier
const TYPES_ACCEPTES = /^(image|video)\//;

// Vrai si le jeton est une session Supabase valide (cliente ou coach). Résultat gardé 10 min en cache.
function sessionValide(jeton) {
  if (!jeton || typeof jeton !== 'string' || jeton.indexOf('sb_') === 0) return false;
  const cache = CacheService.getScriptCache();
  const cle = 'ok_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, jeton));
  if (cache.get(cle)) return true;
  const rep = UrlFetchApp.fetch(SUPABASE_URL + '/auth/v1/user', {
    method: 'get',
    headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + jeton },
    muteHttpExceptions: true,
  });
  if (rep.getResponseCode() !== 200) return false;
  cache.put(cle, '1', 600);
  return true;
}

function reponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (!sessionValide(data.access_token)) {
      return reponse({ success: false, error: 'Connexion requise : reconnecte-toi puis réessaie.' });
    }
    const folder = DriveApp.getFolderById(FOLDER_ID);

    // Support single file or batch upload
    const files = data.files || [{ base64: data.base64, fileName: data.fileName, mimeType: data.mimeType }];
    const results = [];

    for (const file of files) {
      const type = String(file.mimeType || 'image/jpeg');
      if (!TYPES_ACCEPTES.test(type)) {
        return reponse({ success: false, error: 'Type de fichier refusé : images et vidéos uniquement.' });
      }
      // Extraire le base64 pur (enlever le prefix data:image/jpeg;base64,)
      let raw = String(file.base64 || '');
      if (raw.indexOf(',') > -1) raw = raw.split(',')[1];
      if (raw.length * 3 / 4 > TAILLE_MAX) {
        return reponse({ success: false, error: 'Fichier trop lourd (50 Mo maximum).' });
      }

      const blob = Utilities.newBlob(
        Utilities.base64Decode(raw),
        file.mimeType || 'image/jpeg',
        file.fileName || ('fitzone_' + new Date().getTime() + '.jpg')
      );

      const driveFile = folder.createFile(blob);
      driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

      // URL adaptée: images -> uc?export=view (affichage inline), autres (vidéos) -> /file/d/ID/view
      const mime = file.mimeType || '';
      const isImage = mime.indexOf('image/') === 0;
      const viewUrl = isImage
        ? 'https://drive.google.com/uc?export=view&id=' + driveFile.getId()
        : 'https://drive.google.com/file/d/' + driveFile.getId() + '/view';

      results.push({
        id: driveFile.getId(),
        url: viewUrl,
        name: driveFile.getName()
      });
    }

    return ContentService
      .createTextOutput(JSON.stringify({ success: true, files: results }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Test function (run manually to verify access)
function testAccess() {
  const folder = DriveApp.getFolderById(FOLDER_ID);
  Logger.log('Folder name: ' + folder.getName());
  Logger.log('Access OK!');
}
