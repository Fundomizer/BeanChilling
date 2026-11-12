# Setup guides

## Admin setup

This setup is both for testing the admin and for environment setup for development

### Frontend

1. Install npm packages, run the following in your command line (make sure you're in the correct directory `/admin`):

```bash
npm install
```

This will create `/admin/node_modules`.

e.g.:

![alt text](./npm-i.png)

2. Install the [Tailwind CSS intellisense](https://marketplace.visualstudio.com/items?itemName=bradlc.vscode-tailwindcss) extension so that VSCode can detect Tailwind related code.

![alt text](./tailwind-intellisense.png)

3. After installing the Tailwind extension add the following to your `.vscode/settings.json` file so that VSCode will treat plain CSS files as Tailwind CSS files:

```json
{
  // Other configurations
  "files.associations": {
    "*.css": "tailwindcss"
  }
}
```

e.g. `.vscode/settings.json`:

![alt text](./vscode-directory.png)

![alt text](./vscode-settings.png)

4. After setting up your VSCode's environment and installing the packages. Run `npm run dev` in the `./admin` directory. You can access the site through the link.

![alt text](./run-admin.png)

### Setting up the backend

1. Create a Python virtual environment by running the following command inside `backend/`:

```bash
python -m venv .env
```

  This will create files for a python virtual environment. The directory `/backend/.env/` will be created once you run this.

2. Activiate your virtual environment. (Make sure you're in the `backend/` directory)

```bash
.\.env\Scripts\activate
```

e.g.:

![alt text](./activate-env.png)

3. Install requirements and python modules needed for the project.

```bash
pip install -r requirements.txt
```

e.g.:

![alt text](./pip-install.png)

This installs dependencies listed in the txt file.

### MySQL database setup

#### **Setup by importing the SQL file**

See [Setup from Python](#setup-from-python) if you don't have the SQL file

Assuming you are using phpMyAdmin, select the database you created then import the sql file on the "Import" page.

![alt text](./phpImport.png)

NOTE: You can use any database management UI to import the database or you can do it by using MySQL's terminal. Here phpyMyAdmin which is packaged with WAMP was used.

#### **Setup from Python**

Do this if you don't have the SQL file

**Prerequisites**:

- MySQL installed and running
- Have your Python virtual environment setup, `python -m venv .env`
- Activiate your virtual environment, run `.env/Scripts/activate`

**Steps**:

1. Create an empty database (e.g. "beanchilling").

2. Run the command below. This will install the Database from the Python files under `models/`

```bash
flask --app run:server db upgrade
```

Make sure that the database name matches the Database URL. See [config.py](./app/config.py), find `SQLALCHEMY_DATABASE_URI`. The last part in the URL "beanchilling" should match the database name.

```python
SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL", "mysql+pymysql://root:@localhost:3306/beanchilling" # <---- Modify this
    )
```

Or using an `.env.local` file make sure to add the following:

```
DATABASE_URL=mysql+pymysql://root:@localhost:3306/beanchilling
```

See `.env.example` in the root of the backend project.



## Running the server

### Method A

Run the `run.py` file.

```
python run.py
```

You can specify which port or host you want the server to listen on. e.g.

```python
server.run(
        debug=True,
        host="0.0.0.0",
        port=5000
    )
```

Setting the IP/host makes the server to listen on all available IPs

### Method B

Using flask command.

```
flask --app run:server run --host=0.0.0.0 --port=5000 --reload --debug
```

Use flask --help to view more about flask command flags

## Sample admin credentials

The default admin credentials when the database is setup is the following:

- email" `admin@example.com`
- password: `4dm1nP455w0rd`

You can find the sample data insertion in `backend/migrations/*_insert_default_admin_user.py`
