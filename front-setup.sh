#!/bin/bash

echo "🚀 Setting up Televisit24 Frontend..."

# Create React app with Vite + TypeScript
npm create vite@latest frontend -- --template react-ts

cd frontend

echo "📦 Installing dependencies..."

# Core dependencies
npm install

# Routing
npm install react-router-dom

# HTTP client
npm install axios

# Form handling
npm install react-hook-form

# State management (optional but recommended)
npm install @tanstack/react-query

# UI components
npm install lucide-react

# Tailwind CSS
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p

echo "✅ Dependencies installed!"

echo "🎨 Configuring Tailwind CSS..."

# Configure tailwind.config.js
cat > tailwind.config.js << 'EOF'
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
        },
      },
    },
  },
  plugins: [],
}
EOF

# Update src/index.css
cat > src/index.css << 'EOF'
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-gray-50 text-gray-900;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
  }
}

@layer components {
  .btn-primary {
    @apply bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed;
  }
  
  .btn-secondary {
    @apply bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded-lg transition-colors duration-200;
  }
  
  .input-field {
    @apply w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200;
  }
  
  .card {
    @apply bg-white rounded-xl shadow-sm border border-gray-200 p-6;
  }
}
EOF

# Create .env file
cat > .env << 'EOF'
VITE_API_BASE_URL=http://localhost:8000/api/v1
EOF

echo "📁 Creating project structure..."

# Create directory structure
mkdir -p src/{components/{auth,common,layout},pages,services,hooks,utils,types,contexts}

echo "✨ Setup complete!"
echo ""
echo "Next steps:"
echo "1. cd frontend"
echo "2. npm run dev"
echo ""
echo "The app will run on http://localhost:5173"