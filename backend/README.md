# Backend Setup

## Environment setup

Do this if you have a fresh copy, straight from the repo, of the backend source code.

1. Create a Python virtual environment by running the following command inside `backend/`:

```bash
python -m venv .env
```

This will create files for a python virtual environment.

2. Activiate your virtual environment

```bash
.\.env\Scripts\activate
```

3. Install requirements and python modules needed for the project.

```bash
pip install -r requirements.txt
```

This installs dependencies listed in the txt file.

## MySQL database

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

Make sure that the database name matches the Database URL. See [config.py](./app/config.py), find `SQLALCHEMY_DATABASE_URI`.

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

You can specify which which port or host you want the server to listen on. e.g.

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

**NOTES**:

- **Running on local machine:** `python run.py`, or `flask --app run:server run --reload`. Binds to localhost and turns on Flask's debugger.
- **Testing an APK on a phone over Wi-Fi, no cable:** `python serve.py` instead. See [its](./serve.py) module docstring for why this is a separate script rather than a flag on the one above -- in short, the dev server's debugger is fine on localhost and shouldn't be reachable by anything else on the network.
