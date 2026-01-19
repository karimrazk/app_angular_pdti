#!/bin/bash

echo "🚀 Lancement de l'application Angular..."

# Lancer Angular
echo "▶️ ng serve..."
ng serve --open

# attendre que Angular démarre
sleep 6

"/c/Program Files (x86)/Google/Chrome/Application/chrome.exe" http://localhost:4200
