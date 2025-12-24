# Contributing to Twikit-JS

Thank you for your interest in contributing to Twikit-JS! This document provides guidelines and information for contributors.

## 🚀 Getting Started

### Prerequisites

- Node.js 16.0.0 or higher
- npm or yarn
- Git

### Setup Development Environment

1. **Fork and Clone**

   ```bash
   git clone https://github.com/yourusername/twikit-js.git
   cd twikit-js
   ```

2. **Install Dependencies**

   ```bash
   npm install
   ```

3. **Build the Project**

   ```bash
   npm run build
   ```

4. **Run Tests**
   ```bash
   npm test
   ```

## 📝 Development Workflow

### Code Style

- We use ESLint and Prettier for code formatting
- Run `npm run lint` to check for linting issues
- Run `npm run format` to format code automatically

### TypeScript

- All code should be written in TypeScript
- Maintain strict type safety
- Add proper JSDoc comments for public APIs

### Commit Messages

Follow conventional commit format:

- `feat:` new features
- `fix:` bug fixes
- `docs:` documentation changes
- `style:` formatting changes
- `refactor:` code refactoring
- `test:` adding tests
- `chore:` maintenance tasks

Example: `feat: add support for tweet scheduling`

## 🐛 Reporting Issues

When reporting issues, please include:

- Node.js version
- Operating system
- Clear description of the problem
- Steps to reproduce
- Expected vs actual behavior
- Error messages (if any)

## 💡 Feature Requests

Before submitting feature requests:

- Check if it already exists in issues
- Explain the use case and benefits
- Consider if it fits the project scope

## 🔧 Code Contribution Guidelines

### Pull Request Process

1. **Create a Branch**

   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make Changes**
   - Write clean, documented code
   - Add tests for new functionality
   - Update documentation if needed

3. **Test Your Changes**

   ```bash
   npm run build
   npm run lint
   npm test
   ```

4. **Commit and Push**

   ```bash
   git add .
   git commit -m "feat: your feature description"
   git push origin feature/your-feature-name
   ```

5. **Create Pull Request**
   - Use a clear title and description
   - Reference related issues
   - Include screenshots if applicable

### Code Review

- All PRs require review before merging
- Address feedback promptly
- Keep PRs focused and reasonably sized

## 📚 Documentation

- Update README.md for user-facing changes
- Add JSDoc comments for new public APIs
- Update examples if functionality changes
- Keep CHANGELOG.md updated

## 🧪 Testing

- Write unit tests for new features
- Ensure all tests pass before submitting
- Test with real Twitter data when possible (use test accounts)

## 🔒 Security

- Never commit credentials or sensitive data
- Use environment variables for configuration
- Report security issues privately

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

## 🤝 Community

- Be respectful and inclusive
- Help others learn and grow
- Follow the code of conduct

## 📞 Getting Help

- Open an issue for bugs or questions
- Join discussions in existing issues
- Check documentation first

Thank you for contributing to Twikit-JS! 🎉
