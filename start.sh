#!/bin/bash

# Start Ollama in the background
ollama serve &

# Wait a bit to make sure Ollama starts
sleep 5

# Start your server
node server.js
