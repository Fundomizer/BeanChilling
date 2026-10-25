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

4. After setting up your VSCode's environment and installing the packages. Run `npm run dev` in the `./admin` directory. You can access the site through the link.

## Hosted panel

The panel is hosted on Cloudflare Pages at https://beanchilling-admin.pages.dev and talks to the home server.

The home server's address changes whenever its Cloudflare tunnel restarts, so the hosted panel doesn't use a fixed `VITE_API_BASE_URL`. It reads the current address from the team Gist instead (`VITE_TUNNEL_DISCOVERY_URL`, the same `beanchilling-tunnel.json` the mobile app reads), and looks it up again if the server stops answering. See `src/services/server_address_services.ts`.

To redeploy:

1. Create `admin/.env.production.local` (it isn't committed) with:

```
VITE_API_BASE_URL=
VITE_TUNNEL_DISCOVERY_URL=<raw URL of beanchilling-tunnel.json in the team Gist>
```

2. Log in to Cloudflare once with `npx wrangler@4.138.0 login`, on an account with access to the `beanchilling-admin` Pages project.
3. Run `npm run deploy`. The `--branch=main` in that script is what updates the main URL; any other branch only gets a preview URL.

For local development nothing changes: leave `VITE_TUNNEL_DISCOVERY_URL` blank and `npm run dev` uses `VITE_API_BASE_URL` or the Vite `/api` proxy.

## Sample admin credentials

The default admin credentials when the database is setup is the following:

- email" `admin@example.com`
- password: `4dm1nP455w0rd`

You can find the sample data insertion in `backend/migrations/*_insert_default_admin_user.py`

# Dev notes

## Installing Untitled UI components

This React Project uses [Unititled UI](https://www.untitledui.com/) Components. To properly install components you have to run their `npx` command which is usually inside the documentation. Or you can manually add it in but that takes some time. For an example installation, let's install the sidebar:

```bash
npx untitledui@latest add sidebar-navigation-base
```

This only installs the base code for it.

Once you run the command it will ask you where to add the component.

```bash
PS D:\Code\Capstone\admin> npx untitledui@latest add sidebar-navigation-base
? Where would you like to add the components? » components
```

For this project we'll install it in `components/untitled-ui`, for the sake of organisation. Make sure you follow this as to not dirty the project's file structure.

Do note that it will also generate some utility files:

- `providers/route-provider.tsx`
- `providers/theme-provider.tsx`
- `utils/cx.ts`.
- `utils/is-react-component.ts`

Those files already exist so make sure to not change those files and their file.
The command will look for those files, if it does not exist it will make them.
But if it does it will give you the choice to overwrite or not.

Now that we've got the base code, let's say we want to install a variation of the sidebar. Let's go with the "Sections dividers" variation. We've gotta make a new tsx file under `components/untitled-ui/application/app-navigation/`.
Name it the same file name as it is in the documentation. Then paste in the code ex:

```tsx
import { UntitledLogo } from "@/components/foundations/logo/untitledui-logo";
import { MobileNavigationHeader } from "../base-components/mobile-header";
import { NavAccountCard } from "../base-components/nav-account-card";
import { NavItemBase } from "../base-components/nav-item";
import type { NavItemType } from "../config";

// Interfaces etc.

export const SidebarNavigationSectionsSubheadings = ({
  activeUrl = "/",
  items,
}: SidebarNavigationSectionsSubheadingsProps) => {
  // Sidebar code
};
```

For example the `import { UntitledLogo } from "@/components/foundations/logo/untitledui-logo";` does not know where the file is since its in `untitiled-ui`. Change it to:

```tsx
import { UntitledLogo } from "@/components/untitled-ui/foundations/logo/untitledui-logo";
```
