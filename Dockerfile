FROM ubuntu:22.04

# Install Ollama & dependencies
RUN apt update && apt install -y curl git nodejs npm

# Install Ollama
RUN curl -fsSL https://ollama.com/install.sh | sh

# Copy your files
WORKDIR /app
COPY . .

# Install Node.js deps
RUN npm install

# Pull Phi-3 model
RUN ollama pull phi3

# Expose your port
EXPOSE 3000

# Start everything
CMD ["bash", "start.sh"]
