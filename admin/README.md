# Details

BeanChilling Admin Panel for system administration and monitoring

## Setup

1. Install npm packages, run the following in your command line (make sure you're in the correct directory `/admin`):

```bash
npm install
```

2. Install the [Tailwind CSS intellisense](https://marketplace.visualstudio.com/items?itemName=bradlc.vscode-tailwindcss) extension so that VSCode can detect Tailwind related code.

3. After installing the Tailwind extension add the following to your `.vscode/settings.json` file so that VSCode will treat plain CSS files as Tailwind CSS files

```json
{
  // Other configurations
  "files.associations": {
    "*.css": "tailwindcss"
  }
}
```

Note: this React Project uses [Unititled UI](https://www.untitledui.com/) Components
