package config

import (
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	Port             string
	OllamaURL        string
	QdrantURL        string
	EmbedModel       string
	ChatModel        string
	QdrantCollection string
}

func Load() *Config {
	// Intenta cargar .env desde la raíz (cuando corres desde backend/) o directorio actual
	_ = godotenv.Load("../.env")
	_ = godotenv.Load()

	return &Config{
		Port:             getEnv("PORT", "8080"),
		OllamaURL:        getEnv("OLLAMA_URL", "http://localhost:11434"),
		QdrantURL:        getEnv("QDRANT_URL", "http://localhost:6333"),
		EmbedModel:       getEnv("EMBED_MODEL", "nomic-embed-text"),
		ChatModel:        getEnv("CHAT_MODEL", "llama3.2:3b"),
		QdrantCollection: getEnv("QDRANT_COLLECTION", "pokemon_tactics"),
	}
}

func getEnv(key, fallback string) string {
	if val, ok := os.LookupEnv(key); ok && val != "" {
		return val
	}
	return fallback
}
