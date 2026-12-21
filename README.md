<div align="center">
  <img src="build/icon.png" alt="Stanote" width="120" />
  <h1>Stanote</h1>
  <p><strong>Un espace de travail local pour réfléchir, écrire et mener vos projets avec l’IA.</strong></p>
  <p>Vos notes, vos dossiers et vos fils de discussion avec l’IA, réunis autour d’un même dossier.</p>
</div>

---

Stanote est un éditeur de notes et de fichiers pour macOS. Il s’organise autour de votre dossier de travail : vous écrivez en Markdown, consultez vos documents, modifiez les fichiers utiles et utilisez votre assistant IA sans perdre le contexte du projet.

Les fichiers restent sur votre Mac, dans leurs formats habituels. Stanote n’impose ni cloud ni format propriétaire.

## Aperçu

<div align="center">
  <img src="assets/screenshots/apercu.png" alt="Stanote — éditeur, fichiers et assistant dans un même espace de travail" width="49%" />
  <img src="assets/screenshots/apercu2.png" alt="Stanote — consultation de PDF et radio intégrée" width="49%" />
</div>

## Fonctionnalités

- **Éditeur Markdown** — mise en forme directe pour les notes, documents, listes, tableaux et extraits de code. Plusieurs fichiers peuvent rester ouverts, avec sauvegarde automatique.
- **Dossier de travail** — navigateur de fichiers, recherche plein texte, ouverture rapide, création, renommage et synchronisation avec les changements réalisés hors de l’application.
- **Fils de discussion** : chaque conversation avec l’IA est gardée par dossier et reprend là où elle s’est arrêtée, avec l’assistant de votre choix : Claude, Codex, Mistral, ou Ollama en local. On cite un autre fil avec `@` pour en joindre le contenu, et on lance un skill avec `/`. L’assistant peut lire, modifier et créer les fichiers du dossier.
- **Connexion en un clic** : Claude et Codex se connectent avec votre abonnement depuis le panneau, sans passer par le terminal.
- **Fichiers texte et pages web** — les formats usuels s’ouvrent dans un éditeur adapté. Les pages HTML peuvent être consultées sous forme de rendu interactif ou modifiées directement.
- **Terminaux à la demande** : ouverts depuis la liste des fils, comme un fil, ils exécutent vos commandes dans le dossier du projet.
- **Consultation de documents** — aperçu des PDF, images et pages web au sein de l’interface.
- **Interface configurable** : trois colonnes (fils et fichiers, discussion, notes) qu’un clic inverse, thèmes clair et sombre, choix de polices et fenêtres de projet indépendantes.
- **Radio intégrée** — un lecteur discret dans la barre de statut, partagé entre les fenêtres ouvertes.
- **Données locales** — vos notes restent des fichiers Markdown et vos documents ne quittent pas votre machine.

## Installation

**[Télécharger Stanote pour Mac](https://github.com/stefanands/stanote/releases/latest)** — compatible avec les Mac équipés d’une puce Apple (M1, M2, M3, M4…).

Ouvrez le fichier DMG, puis faites glisser Stanote dans le dossier **Applications**.

> L’application est signée et notarisée par Apple : elle s’ouvre normalement depuis macOS.

Une version Windows est disponible en bêta : [Stanote pour Windows](https://github.com/stefanands/stanote/releases/tag/windows-beta).

## Compiler depuis les sources

Prérequis : **Node.js 20+**, **npm**, et les outils en ligne de commande Xcode.

```bash
git clone https://github.com/stefanands/stanote.git
cd stanote
npm install
npm run dev
npm run dist:mac
```

## Technique

Stanote est construit avec Electron, React, TypeScript, Milkdown et xterm.js.

## Contribuer

Les contributions sont les bienvenues — voir [le guide de contribution](docs/CONTRIBUTING.md) et le [Code de conduite](docs/CODE_OF_CONDUCT.md). Pour les problèmes de sécurité : voir la [politique de sécurité](docs/SECURITY.md).

## Crédits

Le pictogramme « nouvel onglet » est dérivé d’une icône créée par **Jessiey**
pour [Noun Project](https://thenounproject.com/).

## Licence

[MIT](LICENSE) © 2026 Stefana Andriason
