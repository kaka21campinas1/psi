from __future__ import annotations

import base64
import hashlib
import hmac
import json
import mimetypes
import os
import secrets
import sqlite3
import sys
import time
import uuid
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, unquote, urlparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


APP_DIR = Path(__file__).resolve().parent
WEB_DIR = APP_DIR / "web"
UPLOAD_DIR = APP_DIR / "uploads"
DB_PATH = Path(os.environ.get("CLINIC_DB_PATH", APP_DIR / "database" / "clinica_psicologia.sqlite"))
HOST = os.environ.get("CLINIC_HOST", "127.0.0.1")
PORT = int(os.environ.get("CLINIC_PORT", "8080"))

TOKENS: dict[str, dict[str, Any]] = {}
TOKEN_TTL_SECONDS = 12 * 60 * 60

ROLE_PERMISSIONS = {
    "Administrador": {"*"},
    "Coordenacao": {"*"},
    "Coordenação": {"*"},
    "Financeiro": {"*"},
    "Administrativo": {
        "dashboard",
        "pacientes",
        "profissionais",
        "usuarios",
        "agendamentos",
        "anamneses",
        "evolucoes",
        "prontuarios",
        "documentos",
        "anexos",
        "contratos",
        "comprovantes",
        "relatorios",
        "logs_acesso",
        "configuracoes",
        "disponibilidades",
    },
    "Recepcao": {
        "dashboard",
        "pacientes",
        "profissionais",
        "agendamentos",
        "configuracoes",
    },
    "Recepção": {
        "dashboard",
        "pacientes",
        "profissionais",
        "agendamentos",
        "configuracoes",
    },
    "Psicologo": {
        "dashboard",
        "pacientes",
        "profissionais",
        "agendamentos",
        "anamneses",
        "evolucoes",
        "prontuarios",
        "documentos",
        "anexos",
        "contratos",
        "logs_acesso",
        "disponibilidades",
        "comprovantes",
    },
    "Psicólogo": {
        "dashboard",
        "pacientes",
        "profissionais",
        "agendamentos",
        "anamneses",
        "evolucoes",
        "prontuarios",
        "documentos",
        "anexos",
        "contratos",
        "logs_acesso",
        "disponibilidades",
        "comprovantes",
    },
}

ADMIN_LIKE_PROFILES = {"Administrador", "Coordenacao", "Coordenação", "Administrativo", "Financeiro"}
PSYCHOLOGIST_PROFILES = {"Psicologo", "Psicólogo"}


def now_iso() -> str:
    return datetime.now().replace(microsecond=0).isoformat()


def public_path(path: Path) -> str:
    try:
        return "/" + path.relative_to(APP_DIR).as_posix()
    except ValueError:
        return path.as_posix()


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 160_000)
    return salt, digest.hex()


def verify_password(password: str, salt: str, digest: str) -> bool:
    _, candidate = hash_password(password, salt)
    return hmac.compare_digest(candidate, digest)


def create_schema(conn: sqlite3.Connection) -> None:
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS usuarios (
            id TEXT PRIMARY KEY,
            nome TEXT NOT NULL,
            usuario TEXT NOT NULL UNIQUE,
            email TEXT,
            perfil TEXT NOT NULL,
            profissional_id TEXT,
            senha_salt TEXT NOT NULL,
            senha_hash TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Ativo',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS profissionais (
            id TEXT PRIMARY KEY,
            nome TEXT NOT NULL,
            cpf TEXT,
            crp TEXT,
            telefone TEXT,
            email TEXT,
            especialidade TEXT,
            dias_atendimento TEXT,
            horarios_disponiveis TEXT,
            valor_padrao_sessao REAL,
            percentual_repasse REAL,
            status TEXT NOT NULL DEFAULT 'Ativo',
            data TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS pacientes (
            id TEXT PRIMARY KEY,
            codigo_interno TEXT UNIQUE,
            nome_completo TEXT NOT NULL,
            nome_social TEXT,
            cpf TEXT,
            data_nascimento TEXT,
            telefone_principal TEXT,
            whatsapp TEXT,
            email TEXT,
            status_paciente TEXT NOT NULL DEFAULT 'Ativo',
            profissional_responsavel TEXT,
            paciente_ativo INTEGER NOT NULL DEFAULT 1,
            data_cadastro TEXT NOT NULL,
            data TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS agendamentos (
            id TEXT PRIMARY KEY,
            paciente_id TEXT,
            profissional_id TEXT,
            inicio TEXT NOT NULL,
            fim TEXT,
            status TEXT NOT NULL DEFAULT 'Agendado',
            modalidade TEXT,
            tipo_atendimento TEXT,
            observacoes TEXT,
            valor REAL,
            data TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE SET NULL,
            FOREIGN KEY (profissional_id) REFERENCES profissionais(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS anamneses (
            id TEXT PRIMARY KEY,
            paciente_id TEXT NOT NULL,
            profissional_id TEXT,
            data_anamnese TEXT NOT NULL,
            risco_atual TEXT,
            nivel_atencao TEXT,
            data TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE,
            FOREIGN KEY (profissional_id) REFERENCES profissionais(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS evolucoes (
            id TEXT PRIMARY KEY,
            paciente_id TEXT NOT NULL,
            profissional_id TEXT,
            data_sessao TEXT NOT NULL,
            sessao_numero INTEGER,
            modalidade TEXT,
            compareceu TEXT,
            resumo TEXT,
            observacoes_sigilosas TEXT,
            data TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE,
            FOREIGN KEY (profissional_id) REFERENCES profissionais(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS pagamentos (
            id TEXT PRIMARY KEY,
            paciente_id TEXT,
            profissional_id TEXT,
            agendamento_id TEXT,
            data_sessao TEXT,
            data_pagamento TEXT,
            valor REAL,
            status TEXT NOT NULL DEFAULT 'Pendente',
            forma_pagamento TEXT,
            observacoes TEXT,
            data TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE SET NULL,
            FOREIGN KEY (profissional_id) REFERENCES profissionais(id) ON DELETE SET NULL,
            FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS contratos (
            id TEXT PRIMARY KEY,
            paciente_id TEXT,
            profissional_id TEXT,
            titulo TEXT NOT NULL,
            conteudo TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Rascunho',
            data TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE,
            FOREIGN KEY (profissional_id) REFERENCES profissionais(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS documentos (
            id TEXT PRIMARY KEY,
            paciente_id TEXT,
            tipo TEXT NOT NULL,
            titulo TEXT NOT NULL,
            arquivo_nome TEXT NOT NULL,
            mime_type TEXT,
            tamanho INTEGER,
            caminho TEXT NOT NULL,
            observacoes TEXT,
            data TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL,
            FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS logs_acesso (
            id TEXT PRIMARY KEY,
            usuario_id TEXT,
            usuario_nome TEXT,
            perfil TEXT,
            acao TEXT NOT NULL,
            entidade TEXT,
            entidade_id TEXT,
            detalhes TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS configuracoes (
            chave TEXT PRIMARY KEY,
            valor TEXT NOT NULL DEFAULT '{}',
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS disponibilidades (
            id TEXT PRIMARY KEY,
            profissional_id TEXT NOT NULL,
            data TEXT NOT NULL,
            inicio TEXT NOT NULL,
            fim TEXT NOT NULL,
            observacoes TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (profissional_id) REFERENCES profissionais(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_pacientes_nome ON pacientes(nome_completo);
        CREATE INDEX IF NOT EXISTS idx_pacientes_status ON pacientes(status_paciente);
        CREATE INDEX IF NOT EXISTS idx_agendamentos_inicio ON agendamentos(inicio);
        CREATE INDEX IF NOT EXISTS idx_disponibilidades_profissional_data ON disponibilidades(profissional_id, data);
        CREATE INDEX IF NOT EXISTS idx_pagamentos_status ON pagamentos(status);
        CREATE INDEX IF NOT EXISTS idx_evolucoes_paciente ON evolucoes(paciente_id);
        CREATE INDEX IF NOT EXISTS idx_anamneses_paciente ON anamneses(paciente_id);
        """
    )
    conn.commit()


def seed_data(conn: sqlite3.Connection) -> None:
    user_count = conn.execute("SELECT COUNT(*) FROM usuarios").fetchone()[0]
    if user_count == 0:
        for nome, usuario, perfil, senha in [
            ("Administrador", "admin", "Administrador", "admin123"),
            ("Recepcao", "recepcao", "Recepcao", "recepcao123"),
            ("Psicologo", "psicologo", "Psicologo", "psi123"),
            ("Financeiro", "financeiro", "Financeiro", "fin123"),
        ]:
            salt, digest = hash_password(senha)
            conn.execute(
                """
                INSERT INTO usuarios
                    (id, nome, usuario, email, perfil, profissional_id, senha_salt, senha_hash, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Ativo', ?, ?)
                """,
                (str(uuid.uuid4()), nome, usuario, f"{usuario}@clinica.local", perfil, None, salt, digest, now_iso(), now_iso()),
            )

    professional_count = conn.execute("SELECT COUNT(*) FROM profissionais").fetchone()[0]
    if professional_count == 0:
        prof_id = str(uuid.uuid4())
        conn.execute(
            """
            INSERT INTO profissionais
                (id, nome, cpf, crp, telefone, email, especialidade, dias_atendimento,
                 horarios_disponiveis, valor_padrao_sessao, percentual_repasse, status, data, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                prof_id,
                "Dra. Ana Ribeiro",
                "",
                "CRP 00/00000",
                "(11) 90000-0000",
                "ana@clinica.local",
                "Psicoterapia individual",
                "Segunda, Quarta e Sexta",
                "08:00 as 18:00",
                120.0,
                60.0,
                "Ativo",
                json.dumps({"observacoes": "Cadastro demonstrativo. Edite ou remova conforme a clinica."}, ensure_ascii=False),
                now_iso(),
                now_iso(),
            ),
        )
    config_count = conn.execute("SELECT COUNT(*) FROM configuracoes WHERE chave = 'clinica'").fetchone()[0]
    if config_count == 0:
        conn.execute(
            "INSERT INTO configuracoes (chave, valor, updated_at) VALUES ('clinica', ?, ?)",
            (
                json.dumps(
                    {
                        "nome_clinica": "ClínicaPsi",
                        "subtitulo": "Gestão interna de pacientes",
                        "telefone": "",
                        "whatsapp": "",
                        "email": "",
                        "cnpj": "",
                        "endereco": "",
                        "cidade": "",
                        "estado": "",
                        "site": "",
                        "observacoes": "",
                        "logo_data_url": "",
                    },
                    ensure_ascii=False,
                ),
                now_iso(),
            ),
        )
    first_professional = conn.execute("SELECT id FROM profissionais WHERE status = 'Ativo' ORDER BY created_at LIMIT 1").fetchone()
    if first_professional:
        conn.execute(
            "UPDATE usuarios SET profissional_id = ?, updated_at = ? WHERE usuario = 'psicologo' AND (profissional_id IS NULL OR profissional_id = '')",
            (first_professional["id"], now_iso()),
        )
        conn.execute(
            """
            UPDATE usuarios
            SET perfil = 'Psicologo', updated_at = ?
            WHERE usuario = 'psicologo'
              AND nome = 'Psicologo'
              AND perfil IN ('Recepcao', 'Recepção')
            """,
            (now_iso(),),
        )
    conn.commit()


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    with get_conn() as conn:
        create_schema(conn)
        seed_data(conn)


def parse_json_field(value: str | None) -> dict[str, Any]:
    if not value:
        return {}
    try:
        loaded = json.loads(value)
        return loaded if isinstance(loaded, dict) else {}
    except json.JSONDecodeError:
        return {}


def row_to_record(row: sqlite3.Row | None) -> dict[str, Any] | None:
    if row is None:
        return None
    raw = dict(row)
    data = parse_json_field(raw.pop("data", "{}"))
    return {**data, **raw}


def rows_to_records(rows: list[sqlite3.Row]) -> list[dict[str, Any]]:
    return [record for row in rows if (record := row_to_record(row)) is not None]


def money_value(value: Any) -> float | None:
    if value in (None, ""):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    cleaned = str(value).replace("R$", "").strip()
    cleaned = "".join(char for char in cleaned if char.isdigit() or char in ",.-")
    if "," in cleaned and "." in cleaned:
        cleaned = cleaned.replace(".", "").replace(",", ".")
    elif "," in cleaned:
        cleaned = cleaned.replace(",", ".")
    try:
        return float(cleaned)
    except ValueError:
        return None


def safe_filename(name: str) -> str:
    name = Path(name or "arquivo").name
    safe = []
    for char in name:
        if char.isalnum() or char in ".-_ ":
            safe.append(char)
        else:
            safe.append("_")
    return "".join(safe).strip() or "arquivo"


def user_can(user: dict[str, Any], resource: str) -> bool:
    permissions = ROLE_PERMISSIONS.get(user.get("perfil"), set())
    return "*" in permissions or resource in permissions


def is_admin_like(user: dict[str, Any] | None) -> bool:
    return bool(user and user.get("perfil") in ADMIN_LIKE_PROFILES)


def is_psychologist(user: dict[str, Any] | None) -> bool:
    return bool(user and user.get("perfil") in PSYCHOLOGIST_PROFILES)


def is_administrative_limited(user: dict[str, Any] | None) -> bool:
    return bool(user and user.get("perfil") == "Administrativo")


def user_can_access_patient(conn: sqlite3.Connection, user: dict[str, Any], paciente_id: str | None) -> bool:
    if not is_psychologist(user):
        return True
    if not paciente_id or not user.get("profissional_id"):
        return False
    row = conn.execute(
        "SELECT id FROM pacientes WHERE id = ? AND profissional_responsavel = ?",
        (paciente_id, user.get("profissional_id")),
    ).fetchone()
    return bool(row)


def require_patient_access(
    handler: "ClinicHandler",
    conn: sqlite3.Connection,
    user: dict[str, Any],
    paciente_id: str | None,
) -> bool:
    if user_can_access_patient(conn, user, paciente_id):
        return True
    if is_psychologist(user) and not user.get("profissional_id"):
        handler.send_error_json("Usuario psicologo sem profissional vinculado.", 403)
    else:
        handler.send_error_json("Voce nao tem permissao para acessar paciente de outro profissional.", 403)
    return False


def patient_scope_filter(user: dict[str, Any], patient_alias: str = "p") -> tuple[str, list[Any]]:
    if not is_psychologist(user):
        return "", []
    if not user.get("profissional_id"):
        return " AND 1 = 0", []
    return f" AND {patient_alias}.profissional_responsavel = ?", [user.get("profissional_id")]


def cleanup_tokens() -> None:
    expires_before = time.time() - TOKEN_TTL_SECONDS
    for token, item in list(TOKENS.items()):
        if item.get("created", 0) < expires_before:
            TOKENS.pop(token, None)


def log_action(user: dict[str, Any] | None, acao: str, entidade: str | None = None, entidade_id: str | None = None, detalhes: Any = None) -> None:
    try:
        with get_conn() as conn:
            conn.execute(
                """
                INSERT INTO logs_acesso
                    (id, usuario_id, usuario_nome, perfil, acao, entidade, entidade_id, detalhes, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    str(uuid.uuid4()),
                    user.get("id") if user else None,
                    user.get("nome") if user else None,
                    user.get("perfil") if user else None,
                    acao,
                    entidade,
                    entidade_id,
                    json.dumps(detalhes, ensure_ascii=False) if detalhes is not None else None,
                    now_iso(),
                ),
            )
            conn.commit()
    except Exception:
        pass


class ClinicHandler(BaseHTTPRequestHandler):
    server_version = "ClinicaPsi/1.0"

    def do_GET(self) -> None:
        self.route()

    def do_POST(self) -> None:
        self.route()

    def do_PUT(self) -> None:
        self.route()

    def do_DELETE(self) -> None:
        self.route()

    def log_message(self, fmt: str, *args: Any) -> None:
        sys.stdout.write("[%s] %s\n" % (self.log_date_time_string(), fmt % args))

    def route(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        api_index = path.find("/api/")
        if api_index >= 0:
            self.handle_api(path[api_index:], parse_qs(parsed.query))
        elif path.startswith("/uploads/") or "/uploads/" in path:
            self.serve_upload(path)
        else:
            self.serve_static(path)

    def send_json(self, payload: Any, status: int = 200) -> None:
        encoded = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)

    def send_error_json(self, message: str, status: int = 400) -> None:
        self.send_json({"error": message}, status)

    def read_json(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length == 0:
            return {}
        data = self.rfile.read(length)
        try:
            payload = json.loads(data.decode("utf-8"))
            if isinstance(payload, dict):
                return payload
            return {"value": payload}
        except json.JSONDecodeError:
            return {}

    def current_user(self) -> dict[str, Any] | None:
        cleanup_tokens()
        header = self.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return None
        token = header.split(" ", 1)[1].strip()
        item = TOKENS.get(token)
        if not item:
            return None
        return item.get("user")

    def require_user(self, resource: str | None = None) -> dict[str, Any] | None:
        user = self.current_user()
        if not user:
            self.send_error_json("Sessao expirada ou usuario nao autenticado.", 401)
            return None
        if resource and resource != "me" and not user_can(user, resource):
            self.send_error_json("Seu perfil nao tem permissao para acessar esta area.", 403)
            return None
        return user

    def handle_api(self, path: str, query: dict[str, list[str]]) -> None:
        parts = [unquote(item) for item in path.strip("/").split("/")]
        resource = parts[1] if len(parts) > 1 else ""
        item_id = parts[2] if len(parts) > 2 else None

        if resource == "health":
            self.send_json({"ok": True, "db": str(DB_PATH), "time": now_iso()})
            return
        if resource == "login" and self.command == "POST":
            self.handle_login()
            return
        if resource == "usuarios_login" and self.command == "GET":
            self.handle_usuarios_login()
            return
        if resource == "configuracoes_public" and self.command == "GET":
            self.handle_configuracoes(None, public=True)
            return
        if resource == "minha_senha" and self.command == "PUT":
            user = self.require_user(None)
            if user:
                self.handle_minha_senha(user)
            return

        user = self.require_user(resource)
        if not user:
            return

        try:
            if resource == "me":
                self.send_json({"user": user})
            elif resource == "dashboard":
                self.handle_dashboard(user)
            elif resource == "pacientes":
                self.handle_pacientes(user, item_id, query)
            elif resource == "profissionais":
                self.handle_profissionais(user, item_id, query)
            elif resource == "agendamentos":
                self.handle_agendamentos(user, item_id, query)
            elif resource == "anamneses":
                self.handle_anamneses(user, item_id, query)
            elif resource == "evolucoes":
                self.handle_evolucoes(user, item_id, query)
            elif resource == "pagamentos":
                self.handle_pagamentos(user, item_id, query)
            elif resource == "contratos":
                self.handle_contratos(user, item_id, query)
            elif resource in {"anexos", "documentos"}:
                self.handle_documentos(user, item_id, query)
            elif resource == "usuarios":
                self.handle_usuarios(user, item_id, query)
            elif resource == "configuracoes":
                self.handle_configuracoes(user)
            elif resource == "disponibilidades":
                self.handle_disponibilidades(user, item_id, query)
            elif resource == "logs_acesso":
                self.handle_logs(query)
            else:
                self.send_error_json("Rota nao encontrada.", 404)
        except sqlite3.IntegrityError as exc:
            self.send_error_json(f"Erro de integridade no banco: {exc}", 409)
        except Exception as exc:
            self.send_error_json(f"Erro interno: {exc}", 500)

    def handle_login(self) -> None:
        payload = self.read_json()
        usuario = str(payload.get("usuario", "")).strip()
        senha = str(payload.get("senha", ""))
        with get_conn() as conn:
            row = conn.execute(
                "SELECT id, nome, usuario, email, perfil, profissional_id, senha_salt, senha_hash, status FROM usuarios WHERE usuario = ?",
                (usuario,),
            ).fetchone()
        if not row or row["status"] != "Ativo" or not verify_password(senha, row["senha_salt"], row["senha_hash"]):
            log_action(None, "login_falhou", "usuarios", None, {"usuario": usuario})
            self.send_error_json("Usuario ou senha invalidos.", 401)
            return
        user = {key: row[key] for key in ["id", "nome", "usuario", "email", "perfil", "profissional_id", "status"]}
        token = secrets.token_urlsafe(32)
        TOKENS[token] = {"user": user, "created": time.time()}
        log_action(user, "login", "usuarios", user["id"])
        self.send_json({"token": token, "user": user})

    def handle_usuarios_login(self) -> None:
        with get_conn() as conn:
            rows = conn.execute(
                """
                SELECT id, nome, usuario, perfil
                FROM usuarios
                WHERE status = 'Ativo'
                ORDER BY nome, usuario
                """
            ).fetchall()
        self.send_json({"usuarios": [dict(row) for row in rows]})

    def handle_dashboard(self, user: dict[str, Any]) -> None:
        today = datetime.now().date().isoformat()
        month_start = datetime.now().replace(day=1).date().isoformat()
        next_day = (datetime.now().date() + timedelta(days=1)).isoformat()
        with get_conn() as conn:
            patient_filter, patient_args = patient_scope_filter(user, "p")
            appointment_filter = ""
            appointment_args: list[Any] = []
            if is_psychologist(user):
                if user.get("profissional_id"):
                    appointment_filter = " AND a.profissional_id = ?"
                    appointment_args = [user.get("profissional_id")]
                else:
                    appointment_filter = " AND 1 = 0"

            pacientes_ativos = conn.execute(
                f"SELECT COUNT(*) FROM pacientes p WHERE p.paciente_ativo = 1{patient_filter}",
                patient_args,
            ).fetchone()[0]
            atendimentos_hoje = conn.execute(
                f"""
                SELECT COUNT(*)
                FROM agendamentos a
                WHERE date(a.inicio) = date(?) AND a.status NOT IN ('Cancelado'){appointment_filter}
                """,
                [today, *appointment_args],
            ).fetchone()[0]
            if user_can(user, "pagamentos") and not is_administrative_limited(user):
                pendente = conn.execute("SELECT COALESCE(SUM(valor), 0) FROM pagamentos WHERE status IN ('Pendente', 'Atrasado')").fetchone()[0]
                faturamento_mes = conn.execute(
                    "SELECT COALESCE(SUM(valor), 0) FROM pagamentos WHERE status = 'Pago' AND date(COALESCE(data_pagamento, data_sessao, created_at)) >= date(?)",
                    (month_start,),
                ).fetchone()[0]
            else:
                pendente = 0
                faturamento_mes = 0
            proximos = conn.execute(
                f"""
                SELECT a.*, p.nome_completo AS paciente_nome, pr.nome AS profissional_nome
                FROM agendamentos a
                LEFT JOIN pacientes p ON p.id = a.paciente_id
                LEFT JOIN profissionais pr ON pr.id = a.profissional_id
                WHERE datetime(a.inicio) >= datetime(?) AND datetime(a.inicio) < datetime(?){appointment_filter}
                ORDER BY a.inicio
                LIMIT 8
                """,
                [today, next_day, *appointment_args],
            ).fetchall()
            faltas = conn.execute(
                f"""
                SELECT a.*, p.nome_completo AS paciente_nome, pr.nome AS profissional_nome
                FROM agendamentos a
                LEFT JOIN pacientes p ON p.id = a.paciente_id
                LEFT JOIN profissionais pr ON pr.id = a.profissional_id
                WHERE a.status = 'Faltou'{appointment_filter}
                ORDER BY a.inicio DESC
                LIMIT 5
                """,
                appointment_args,
            ).fetchall()
        self.send_json(
            {
                "pacientes_ativos": pacientes_ativos,
                "atendimentos_hoje": atendimentos_hoje,
                "pagamentos_pendentes": pendente or 0,
                "faturamento_mes": faturamento_mes or 0,
                "agenda_hoje": rows_to_records(proximos),
                "faltas_recentes": rows_to_records(faltas),
            }
        )

    def handle_pacientes(self, user: dict[str, Any], item_id: str | None, query: dict[str, list[str]]) -> None:
        if self.command == "GET":
            with get_conn() as conn:
                if item_id:
                    if is_psychologist(user):
                        if not user.get("profissional_id"):
                            self.send_error_json("Usuario psicologo sem profissional vinculado.", 403)
                            return
                        row = conn.execute(
                            "SELECT * FROM pacientes WHERE id = ? AND profissional_responsavel = ?",
                            (item_id, user.get("profissional_id")),
                        ).fetchone()
                    else:
                        row = conn.execute("SELECT * FROM pacientes WHERE id = ?", (item_id,)).fetchone()
                    if not row:
                        self.send_error_json("Paciente nao encontrado.", 404)
                        return
                    self.send_json({"paciente": row_to_record(row)})
                    return
                q = (query.get("q", [""])[0] or "").strip()
                status = (query.get("status", [""])[0] or "").strip()
                sql = "SELECT * FROM pacientes WHERE 1=1"
                args: list[Any] = []
                if q:
                    sql += " AND (nome_completo LIKE ? OR cpf LIKE ? OR telefone_principal LIKE ? OR whatsapp LIKE ? OR codigo_interno LIKE ?)"
                    like = f"%{q}%"
                    args.extend([like, like, like, like, like])
                if status:
                    sql += " AND status_paciente = ?"
                    args.append(status)
                if is_psychologist(user):
                    if not user.get("profissional_id"):
                        self.send_json({"pacientes": []})
                        return
                    sql += " AND profissional_responsavel = ?"
                    args.append(user.get("profissional_id"))
                sql += " ORDER BY updated_at DESC, nome_completo"
                rows = conn.execute(sql, args).fetchall()
                self.send_json({"pacientes": rows_to_records(rows)})
                return

        payload = self.read_json()
        data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
        if is_psychologist(user):
            if not user.get("profissional_id"):
                self.send_error_json("Usuario psicologo sem profissional vinculado.", 403)
                return
            data["profissional_responsavel"] = user.get("profissional_id")
        if self.command == "POST":
            patient_id = str(uuid.uuid4())
            created = now_iso()
            codigo = data.get("codigo_interno") or f"PAC-{datetime.now().strftime('%Y%m%d')}-{patient_id[:5].upper()}"
            nome = str(data.get("nome_completo", "")).strip()
            if not nome:
                self.send_error_json("Nome completo e obrigatorio.", 422)
                return
            data.setdefault("codigo_interno", codigo)
            data.setdefault("data_cadastro", datetime.now().date().isoformat())
            with get_conn() as conn:
                conn.execute(
                    """
                    INSERT INTO pacientes
                        (id, codigo_interno, nome_completo, nome_social, cpf, data_nascimento, telefone_principal,
                         whatsapp, email, status_paciente, profissional_responsavel, paciente_ativo, data_cadastro,
                         data, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        patient_id,
                        codigo,
                        nome,
                        data.get("nome_social", ""),
                        data.get("cpf", ""),
                        data.get("data_nascimento", ""),
                        data.get("telefone_principal", ""),
                        data.get("whatsapp", ""),
                        data.get("email", ""),
                        data.get("status_paciente", "Ativo"),
                        data.get("profissional_responsavel", ""),
                        1 if str(data.get("paciente_ativo", "Sim")) != "Não" else 0,
                        data.get("data_cadastro", datetime.now().date().isoformat()),
                        json.dumps(data, ensure_ascii=False),
                        created,
                        created,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM pacientes WHERE id = ?", (patient_id,)).fetchone()
            log_action(user, "criou_paciente", "pacientes", patient_id, {"nome": nome})
            self.send_json({"paciente": row_to_record(row)}, 201)
            return

        if self.command == "PUT" and item_id:
            nome = str(data.get("nome_completo", "")).strip()
            if not nome:
                self.send_error_json("Nome completo e obrigatorio.", 422)
                return
            with get_conn() as conn:
                current = conn.execute("SELECT * FROM pacientes WHERE id = ?", (item_id,)).fetchone()
                if not current:
                    self.send_error_json("Paciente nao encontrado.", 404)
                    return
                if is_psychologist(user) and current["profissional_responsavel"] != user.get("profissional_id"):
                    self.send_error_json("Voce nao tem permissao para alterar paciente de outro profissional.", 403)
                    return
                conn.execute(
                    """
                    UPDATE pacientes
                    SET codigo_interno = ?, nome_completo = ?, nome_social = ?, cpf = ?, data_nascimento = ?,
                        telefone_principal = ?, whatsapp = ?, email = ?, status_paciente = ?,
                        profissional_responsavel = ?, paciente_ativo = ?, data_cadastro = ?, data = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        data.get("codigo_interno") or current["codigo_interno"],
                        nome,
                        data.get("nome_social", ""),
                        data.get("cpf", ""),
                        data.get("data_nascimento", ""),
                        data.get("telefone_principal", ""),
                        data.get("whatsapp", ""),
                        data.get("email", ""),
                        data.get("status_paciente", "Ativo"),
                        data.get("profissional_responsavel", ""),
                        1 if str(data.get("paciente_ativo", "Sim")) != "Não" else 0,
                        data.get("data_cadastro") or current["data_cadastro"],
                        json.dumps(data, ensure_ascii=False),
                        now_iso(),
                        item_id,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM pacientes WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "alterou_paciente", "pacientes", item_id, {"nome": nome})
            self.send_json({"paciente": row_to_record(row)})
            return

        if self.command == "DELETE" and item_id:
            with get_conn() as conn:
                if is_psychologist(user):
                    current = conn.execute("SELECT profissional_responsavel FROM pacientes WHERE id = ?", (item_id,)).fetchone()
                    if not current or current["profissional_responsavel"] != user.get("profissional_id"):
                        self.send_error_json("Voce nao tem permissao para inativar paciente de outro profissional.", 403)
                        return
                conn.execute(
                    "UPDATE pacientes SET paciente_ativo = 0, status_paciente = 'Inativo', updated_at = ? WHERE id = ?",
                    (now_iso(), item_id),
                )
                conn.commit()
            log_action(user, "inativou_paciente", "pacientes", item_id)
            self.send_json({"ok": True})
            return

        self.send_error_json("Metodo nao permitido.", 405)

    def handle_profissionais(self, user: dict[str, Any], item_id: str | None, query: dict[str, list[str]]) -> None:
        if self.command == "GET":
            with get_conn() as conn:
                if item_id:
                    row = conn.execute("SELECT * FROM profissionais WHERE id = ?", (item_id,)).fetchone()
                    self.send_json({"profissional": row_to_record(row)})
                    return
                rows = conn.execute("SELECT * FROM profissionais ORDER BY status, nome").fetchall()
                self.send_json({"profissionais": rows_to_records(rows)})
                return
        if not is_admin_like(user):
            self.send_error_json("Apenas administrador, coordenação, administrativo ou financeiro pode alterar profissionais.", 403)
            return
        payload = self.read_json()
        data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
        if self.command == "POST":
            item_id = str(uuid.uuid4())
            created = now_iso()
            with get_conn() as conn:
                conn.execute(
                    """
                    INSERT INTO profissionais
                        (id, nome, cpf, crp, telefone, email, especialidade, dias_atendimento,
                         horarios_disponiveis, valor_padrao_sessao, percentual_repasse, status, data, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        item_id,
                        data.get("nome", ""),
                        data.get("cpf", ""),
                        data.get("crp", ""),
                        data.get("telefone", ""),
                        data.get("email", ""),
                        data.get("especialidade", ""),
                        data.get("dias_atendimento", ""),
                        data.get("horarios_disponiveis", ""),
                        money_value(data.get("valor_padrao_sessao")),
                        money_value(data.get("percentual_repasse")),
                        data.get("status", "Ativo"),
                        json.dumps(data, ensure_ascii=False),
                        created,
                        created,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM profissionais WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "criou_profissional", "profissionais", item_id)
            self.send_json({"profissional": row_to_record(row)}, 201)
            return
        if self.command == "PUT" and item_id:
            with get_conn() as conn:
                conn.execute(
                    """
                    UPDATE profissionais
                    SET nome = ?, cpf = ?, crp = ?, telefone = ?, email = ?, especialidade = ?,
                        dias_atendimento = ?, horarios_disponiveis = ?, valor_padrao_sessao = ?,
                        percentual_repasse = ?, status = ?, data = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        data.get("nome", ""),
                        data.get("cpf", ""),
                        data.get("crp", ""),
                        data.get("telefone", ""),
                        data.get("email", ""),
                        data.get("especialidade", ""),
                        data.get("dias_atendimento", ""),
                        data.get("horarios_disponiveis", ""),
                        money_value(data.get("valor_padrao_sessao")),
                        money_value(data.get("percentual_repasse")),
                        data.get("status", "Ativo"),
                        json.dumps(data, ensure_ascii=False),
                        now_iso(),
                        item_id,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM profissionais WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "alterou_profissional", "profissionais", item_id)
            self.send_json({"profissional": row_to_record(row)})
            return
        if self.command == "DELETE" and item_id:
            with get_conn() as conn:
                current = conn.execute("SELECT id, nome FROM profissionais WHERE id = ?", (item_id,)).fetchone()
                if not current:
                    self.send_error_json("Profissional nao encontrado.", 404)
                    return
                conn.execute("UPDATE usuarios SET profissional_id = NULL, updated_at = ? WHERE profissional_id = ?", (now_iso(), item_id))
                conn.execute("UPDATE pacientes SET profissional_responsavel = NULL, updated_at = ? WHERE profissional_responsavel = ?", (now_iso(), item_id))
                conn.execute("DELETE FROM profissionais WHERE id = ?", (item_id,))
                conn.commit()
            log_action(user, "excluiu_profissional", "profissionais", item_id, {"nome": current["nome"]})
            self.send_json({"ok": True})
            return
        self.send_error_json("Metodo nao permitido.", 405)

    def handle_agendamentos(self, user: dict[str, Any], item_id: str | None, query: dict[str, list[str]]) -> None:
        if self.command == "GET":
            with get_conn() as conn:
                if item_id:
                    if is_psychologist(user):
                        if not user.get("profissional_id"):
                            self.send_error_json("Usuario psicologo sem profissional vinculado.", 403)
                            return
                        row = conn.execute(
                            "SELECT * FROM agendamentos WHERE id = ? AND profissional_id = ?",
                            (item_id, user.get("profissional_id")),
                        ).fetchone()
                    else:
                        row = conn.execute("SELECT * FROM agendamentos WHERE id = ?", (item_id,)).fetchone()
                    self.send_json({"agendamento": row_to_record(row)})
                    return
                date_value = (query.get("date", [""])[0] or "").strip()
                profissional = (query.get("profissional_id", [""])[0] or "").strip()
                status = (query.get("status", [""])[0] or "").strip()
                sql = """
                    SELECT a.*, p.nome_completo AS paciente_nome, pr.nome AS profissional_nome
                    FROM agendamentos a
                    LEFT JOIN pacientes p ON p.id = a.paciente_id
                    LEFT JOIN profissionais pr ON pr.id = a.profissional_id
                    WHERE 1=1
                """
                args: list[Any] = []
                if is_psychologist(user):
                    if not user.get("profissional_id"):
                        self.send_json({"agendamentos": []})
                        return
                    sql += " AND a.profissional_id = ?"
                    args.append(user.get("profissional_id"))
                if date_value:
                    sql += " AND date(a.inicio) = date(?)"
                    args.append(date_value)
                if profissional and not is_psychologist(user):
                    sql += " AND a.profissional_id = ?"
                    args.append(profissional)
                if status:
                    sql += " AND a.status = ?"
                    args.append(status)
                sql += " ORDER BY a.inicio"
                rows = conn.execute(sql, args).fetchall()
                self.send_json({"agendamentos": rows_to_records(rows)})
                return

        payload = self.read_json()
        data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
        if is_psychologist(user):
            if not user.get("profissional_id"):
                self.send_error_json("Usuario psicologo sem profissional vinculado.", 403)
                return
            data["profissional_id"] = user.get("profissional_id")
        if self.command == "POST":
            item_id = str(uuid.uuid4())
            created = now_iso()
            with get_conn() as conn:
                conn.execute(
                    """
                    INSERT INTO agendamentos
                        (id, paciente_id, profissional_id, inicio, fim, status, modalidade,
                         tipo_atendimento, observacoes, valor, data, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        item_id,
                        data.get("paciente_id") or None,
                        data.get("profissional_id") or None,
                        data.get("inicio") or now_iso(),
                        data.get("fim") or "",
                        data.get("status", "Agendado"),
                        data.get("modalidade", ""),
                        data.get("tipo_atendimento", ""),
                        data.get("observacoes", ""),
                        money_value(data.get("valor")),
                        json.dumps(data, ensure_ascii=False),
                        created,
                        created,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM agendamentos WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "criou_agendamento", "agendamentos", item_id)
            self.send_json({"agendamento": row_to_record(row)}, 201)
            return
        if self.command == "PUT" and item_id:
            with get_conn() as conn:
                if is_psychologist(user):
                    current = conn.execute("SELECT profissional_id FROM agendamentos WHERE id = ?", (item_id,)).fetchone()
                    if not current or current["profissional_id"] != user.get("profissional_id"):
                        self.send_error_json("Voce nao tem permissao para alterar agendamento de outro profissional.", 403)
                        return
                conn.execute(
                    """
                    UPDATE agendamentos
                    SET paciente_id = ?, profissional_id = ?, inicio = ?, fim = ?, status = ?, modalidade = ?,
                        tipo_atendimento = ?, observacoes = ?, valor = ?, data = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        data.get("paciente_id") or None,
                        data.get("profissional_id") or None,
                        data.get("inicio") or now_iso(),
                        data.get("fim") or "",
                        data.get("status", "Agendado"),
                        data.get("modalidade", ""),
                        data.get("tipo_atendimento", ""),
                        data.get("observacoes", ""),
                        money_value(data.get("valor")),
                        json.dumps(data, ensure_ascii=False),
                        now_iso(),
                        item_id,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM agendamentos WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "alterou_agendamento", "agendamentos", item_id, {"status": data.get("status")})
            self.send_json({"agendamento": row_to_record(row)})
            return
        self.send_error_json("Metodo nao permitido.", 405)

    def handle_anamneses(self, user: dict[str, Any], item_id: str | None, query: dict[str, list[str]]) -> None:
        if self.command == "GET":
            paciente_id = (query.get("paciente_id", [""])[0] or "").strip()
            with get_conn() as conn:
                if item_id:
                    if is_psychologist(user):
                        row = conn.execute(
                            """
                            SELECT a.*
                            FROM anamneses a
                            LEFT JOIN pacientes p ON p.id = a.paciente_id
                            WHERE a.id = ? AND p.profissional_responsavel = ?
                            """,
                            (item_id, user.get("profissional_id")),
                        ).fetchone()
                    else:
                        row = conn.execute("SELECT * FROM anamneses WHERE id = ?", (item_id,)).fetchone()
                    if not row:
                        self.send_error_json("Anamnese nao encontrada.", 404)
                        return
                    self.send_json({"anamnese": row_to_record(row)})
                    return
                if paciente_id:
                    if not require_patient_access(self, conn, user, paciente_id):
                        return
                    rows = conn.execute("SELECT * FROM anamneses WHERE paciente_id = ? ORDER BY data_anamnese DESC", (paciente_id,)).fetchall()
                else:
                    scope_sql, scope_args = patient_scope_filter(user, "p")
                    rows = conn.execute(
                        f"""
                        SELECT a.*, p.nome_completo AS paciente_nome, pr.nome AS profissional_nome
                        FROM anamneses a
                        LEFT JOIN pacientes p ON p.id = a.paciente_id
                        LEFT JOIN profissionais pr ON pr.id = a.profissional_id
                        WHERE 1=1{scope_sql}
                        ORDER BY a.data_anamnese DESC
                        """,
                        scope_args,
                    ).fetchall()
            self.send_json({"anamneses": rows_to_records(rows)})
            return
        payload = self.read_json()
        data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
        if self.command == "POST":
            item_id = str(uuid.uuid4())
            created = now_iso()
            with get_conn() as conn:
                if not require_patient_access(self, conn, user, data.get("paciente_id")):
                    return
                if is_psychologist(user):
                    data["profissional_id"] = user.get("profissional_id")
                conn.execute(
                    """
                    INSERT INTO anamneses
                        (id, paciente_id, profissional_id, data_anamnese, risco_atual,
                         nivel_atencao, data, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        item_id,
                        data.get("paciente_id"),
                        data.get("profissional_id") or None,
                        data.get("data_anamnese") or datetime.now().date().isoformat(),
                        data.get("risco_atual", ""),
                        data.get("nivel_atencao", ""),
                        json.dumps(data, ensure_ascii=False),
                        created,
                        created,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM anamneses WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "criou_anamnese", "anamneses", item_id, {"paciente_id": data.get("paciente_id")})
            self.send_json({"anamnese": row_to_record(row)}, 201)
            return
        if self.command == "PUT" and item_id:
            with get_conn() as conn:
                current = conn.execute("SELECT paciente_id FROM anamneses WHERE id = ?", (item_id,)).fetchone()
                if not current:
                    self.send_error_json("Anamnese nao encontrada.", 404)
                    return
                if not require_patient_access(self, conn, user, current["paciente_id"]):
                    return
                if not require_patient_access(self, conn, user, data.get("paciente_id")):
                    return
                if is_psychologist(user):
                    data["profissional_id"] = user.get("profissional_id")
                conn.execute(
                    """
                    UPDATE anamneses
                    SET paciente_id = ?, profissional_id = ?, data_anamnese = ?, risco_atual = ?,
                        nivel_atencao = ?, data = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        data.get("paciente_id"),
                        data.get("profissional_id") or None,
                        data.get("data_anamnese") or datetime.now().date().isoformat(),
                        data.get("risco_atual", ""),
                        data.get("nivel_atencao", ""),
                        json.dumps(data, ensure_ascii=False),
                        now_iso(),
                        item_id,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM anamneses WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "alterou_anamnese", "anamneses", item_id)
            self.send_json({"anamnese": row_to_record(row)})
            return
        self.send_error_json("Metodo nao permitido.", 405)

    def handle_evolucoes(self, user: dict[str, Any], item_id: str | None, query: dict[str, list[str]]) -> None:
        if self.command == "GET":
            paciente_id = (query.get("paciente_id", [""])[0] or "").strip()
            with get_conn() as conn:
                if item_id:
                    if is_psychologist(user):
                        row = conn.execute(
                            """
                            SELECT e.*
                            FROM evolucoes e
                            LEFT JOIN pacientes p ON p.id = e.paciente_id
                            WHERE e.id = ? AND p.profissional_responsavel = ?
                            """,
                            (item_id, user.get("profissional_id")),
                        ).fetchone()
                    else:
                        row = conn.execute("SELECT * FROM evolucoes WHERE id = ?", (item_id,)).fetchone()
                    if not row:
                        self.send_error_json("Evolucao nao encontrada.", 404)
                        return
                    self.send_json({"evolucao": row_to_record(row)})
                    return
                if paciente_id:
                    if not require_patient_access(self, conn, user, paciente_id):
                        return
                    rows = conn.execute(
                        """
                        SELECT e.*, pr.nome AS profissional_nome
                        FROM evolucoes e
                        LEFT JOIN profissionais pr ON pr.id = e.profissional_id
                        WHERE e.paciente_id = ?
                        ORDER BY e.data_sessao DESC
                        """,
                        (paciente_id,),
                    ).fetchall()
                else:
                    scope_sql, scope_args = patient_scope_filter(user, "p")
                    rows = conn.execute(
                        f"""
                        SELECT e.*, p.nome_completo AS paciente_nome, pr.nome AS profissional_nome
                        FROM evolucoes e
                        LEFT JOIN pacientes p ON p.id = e.paciente_id
                        LEFT JOIN profissionais pr ON pr.id = e.profissional_id
                        WHERE 1=1{scope_sql}
                        ORDER BY e.data_sessao DESC
                        LIMIT 100
                        """,
                        scope_args,
                    ).fetchall()
            self.send_json({"evolucoes": rows_to_records(rows)})
            return
        payload = self.read_json()
        data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
        if self.command == "POST":
            item_id = str(uuid.uuid4())
            created = now_iso()
            with get_conn() as conn:
                if not require_patient_access(self, conn, user, data.get("paciente_id")):
                    return
                if is_psychologist(user):
                    data["profissional_id"] = user.get("profissional_id")
                conn.execute(
                    """
                    INSERT INTO evolucoes
                        (id, paciente_id, profissional_id, data_sessao, sessao_numero,
                         modalidade, compareceu, resumo, observacoes_sigilosas, data, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        item_id,
                        data.get("paciente_id"),
                        data.get("profissional_id") or None,
                        data.get("data_sessao") or datetime.now().date().isoformat(),
                        int(data.get("sessao_numero") or 0) or None,
                        data.get("modalidade", ""),
                        data.get("compareceu", ""),
                        data.get("resumo", ""),
                        data.get("observacoes_sigilosas", ""),
                        json.dumps(data, ensure_ascii=False),
                        created,
                        created,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM evolucoes WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "criou_evolucao", "evolucoes", item_id, {"paciente_id": data.get("paciente_id")})
            self.send_json({"evolucao": row_to_record(row)}, 201)
            return
        if self.command == "PUT" and item_id:
            with get_conn() as conn:
                current = conn.execute("SELECT paciente_id FROM evolucoes WHERE id = ?", (item_id,)).fetchone()
                if not current:
                    self.send_error_json("Evolucao nao encontrada.", 404)
                    return
                if not require_patient_access(self, conn, user, current["paciente_id"]):
                    return
                if not require_patient_access(self, conn, user, data.get("paciente_id")):
                    return
                if is_psychologist(user):
                    data["profissional_id"] = user.get("profissional_id")
                conn.execute(
                    """
                    UPDATE evolucoes
                    SET paciente_id = ?, profissional_id = ?, data_sessao = ?, sessao_numero = ?,
                        modalidade = ?, compareceu = ?, resumo = ?, observacoes_sigilosas = ?, data = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        data.get("paciente_id"),
                        data.get("profissional_id") or None,
                        data.get("data_sessao") or datetime.now().date().isoformat(),
                        int(data.get("sessao_numero") or 0) or None,
                        data.get("modalidade", ""),
                        data.get("compareceu", ""),
                        data.get("resumo", ""),
                        data.get("observacoes_sigilosas", ""),
                        json.dumps(data, ensure_ascii=False),
                        now_iso(),
                        item_id,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM evolucoes WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "alterou_evolucao", "evolucoes", item_id)
            self.send_json({"evolucao": row_to_record(row)})
            return
        if self.command == "DELETE" and item_id:
            with get_conn() as conn:
                current = conn.execute(
                    """
                    SELECT e.id, e.paciente_id, p.profissional_responsavel
                    FROM evolucoes e
                    LEFT JOIN pacientes p ON p.id = e.paciente_id
                    WHERE e.id = ?
                    """,
                    (item_id,),
                ).fetchone()
                if not current:
                    self.send_error_json("Evolucao nao encontrada.", 404)
                    return
                if is_psychologist(user) and current["profissional_responsavel"] != user.get("profissional_id"):
                    self.send_error_json("Voce nao tem permissao para excluir evolucao de outro profissional.", 403)
                    return
                conn.execute("DELETE FROM evolucoes WHERE id = ?", (item_id,))
                conn.commit()
            log_action(user, "excluiu_evolucao", "evolucoes", item_id)
            self.send_json({"ok": True})
            return
        self.send_error_json("Metodo nao permitido.", 405)

    def handle_pagamentos(self, user: dict[str, Any], item_id: str | None, query: dict[str, list[str]]) -> None:
        if is_administrative_limited(user):
            self.send_error_json("Perfil administrativo nao acessa pagamentos do paciente.", 403)
            return
        if self.command == "GET":
            paciente_id = (query.get("paciente_id", [""])[0] or "").strip()
            status = (query.get("status", [""])[0] or "").strip()
            with get_conn() as conn:
                if item_id:
                    row = conn.execute("SELECT * FROM pagamentos WHERE id = ?", (item_id,)).fetchone()
                    self.send_json({"pagamento": row_to_record(row)})
                    return
                sql = """
                    SELECT pg.*, p.nome_completo AS paciente_nome, pr.nome AS profissional_nome
                    FROM pagamentos pg
                    LEFT JOIN pacientes p ON p.id = pg.paciente_id
                    LEFT JOIN profissionais pr ON pr.id = pg.profissional_id
                    WHERE 1=1
                """
                args: list[Any] = []
                if paciente_id:
                    sql += " AND pg.paciente_id = ?"
                    args.append(paciente_id)
                if status:
                    sql += " AND pg.status = ?"
                    args.append(status)
                sql += " ORDER BY COALESCE(pg.data_sessao, pg.created_at) DESC"
                rows = conn.execute(sql, args).fetchall()
            self.send_json({"pagamentos": rows_to_records(rows)})
            return
        payload = self.read_json()
        data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
        if self.command == "POST":
            item_id = str(uuid.uuid4())
            created = now_iso()
            with get_conn() as conn:
                conn.execute(
                    """
                    INSERT INTO pagamentos
                        (id, paciente_id, profissional_id, agendamento_id, data_sessao, data_pagamento,
                         valor, status, forma_pagamento, observacoes, data, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        item_id,
                        data.get("paciente_id") or None,
                        data.get("profissional_id") or None,
                        data.get("agendamento_id") or None,
                        data.get("data_sessao", ""),
                        data.get("data_pagamento", ""),
                        money_value(data.get("valor")),
                        data.get("status", "Pendente"),
                        data.get("forma_pagamento", ""),
                        data.get("observacoes", ""),
                        json.dumps(data, ensure_ascii=False),
                        created,
                        created,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM pagamentos WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "criou_pagamento", "pagamentos", item_id)
            self.send_json({"pagamento": row_to_record(row)}, 201)
            return
        if self.command == "PUT" and item_id:
            with get_conn() as conn:
                conn.execute(
                    """
                    UPDATE pagamentos
                    SET paciente_id = ?, profissional_id = ?, agendamento_id = ?, data_sessao = ?,
                        data_pagamento = ?, valor = ?, status = ?, forma_pagamento = ?, observacoes = ?,
                        data = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        data.get("paciente_id") or None,
                        data.get("profissional_id") or None,
                        data.get("agendamento_id") or None,
                        data.get("data_sessao", ""),
                        data.get("data_pagamento", ""),
                        money_value(data.get("valor")),
                        data.get("status", "Pendente"),
                        data.get("forma_pagamento", ""),
                        data.get("observacoes", ""),
                        json.dumps(data, ensure_ascii=False),
                        now_iso(),
                        item_id,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM pagamentos WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "alterou_pagamento", "pagamentos", item_id, {"status": data.get("status")})
            self.send_json({"pagamento": row_to_record(row)})
            return
        if self.command == "DELETE" and item_id:
            with get_conn() as conn:
                current = conn.execute("SELECT id, paciente_id, valor, status FROM pagamentos WHERE id = ?", (item_id,)).fetchone()
                if not current:
                    self.send_error_json("Pagamento nao encontrado.", 404)
                    return
                conn.execute("DELETE FROM pagamentos WHERE id = ?", (item_id,))
                conn.commit()
            log_action(user, "excluiu_pagamento", "pagamentos", item_id, {"paciente_id": current["paciente_id"], "valor": current["valor"], "status": current["status"]})
            self.send_json({"ok": True})
            return
        self.send_error_json("Metodo nao permitido.", 405)

    def handle_contratos(self, user: dict[str, Any], item_id: str | None, query: dict[str, list[str]]) -> None:
        if self.command == "GET":
            paciente_id = (query.get("paciente_id", [""])[0] or "").strip()
            with get_conn() as conn:
                if item_id:
                    if is_psychologist(user):
                        row = conn.execute(
                            """
                            SELECT c.*
                            FROM contratos c
                            LEFT JOIN pacientes p ON p.id = c.paciente_id
                            WHERE c.id = ? AND p.profissional_responsavel = ?
                            """,
                            (item_id, user.get("profissional_id")),
                        ).fetchone()
                    else:
                        row = conn.execute("SELECT * FROM contratos WHERE id = ?", (item_id,)).fetchone()
                    if not row:
                        self.send_error_json("Contrato nao encontrado.", 404)
                        return
                    self.send_json({"contrato": row_to_record(row)})
                    return
                if paciente_id:
                    if not require_patient_access(self, conn, user, paciente_id):
                        return
                    rows = conn.execute("SELECT * FROM contratos WHERE paciente_id = ? ORDER BY updated_at DESC", (paciente_id,)).fetchall()
                else:
                    scope_sql, scope_args = patient_scope_filter(user, "p")
                    rows = conn.execute(
                        f"""
                        SELECT c.*, p.nome_completo AS paciente_nome, pr.nome AS profissional_nome
                        FROM contratos c
                        LEFT JOIN pacientes p ON p.id = c.paciente_id
                        LEFT JOIN profissionais pr ON pr.id = c.profissional_id
                        WHERE 1=1{scope_sql}
                        ORDER BY c.updated_at DESC
                        """,
                        scope_args,
                    ).fetchall()
            self.send_json({"contratos": rows_to_records(rows)})
            return
        payload = self.read_json()
        data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
        if self.command == "POST":
            item_id = str(uuid.uuid4())
            created = now_iso()
            with get_conn() as conn:
                if not require_patient_access(self, conn, user, data.get("paciente_id")):
                    return
                if is_psychologist(user):
                    data["profissional_id"] = user.get("profissional_id")
                conn.execute(
                    """
                    INSERT INTO contratos
                        (id, paciente_id, profissional_id, titulo, conteudo, status, data, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        item_id,
                        data.get("paciente_id") or None,
                        data.get("profissional_id") or None,
                        data.get("titulo", "Contrato de Prestacao de Servicos Psicologicos"),
                        data.get("conteudo", ""),
                        data.get("status", "Rascunho"),
                        json.dumps(data, ensure_ascii=False),
                        created,
                        created,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM contratos WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "criou_contrato", "contratos", item_id)
            self.send_json({"contrato": row_to_record(row)}, 201)
            return
        if self.command == "PUT" and item_id:
            with get_conn() as conn:
                current = conn.execute("SELECT paciente_id FROM contratos WHERE id = ?", (item_id,)).fetchone()
                if not current:
                    self.send_error_json("Contrato nao encontrado.", 404)
                    return
                if not require_patient_access(self, conn, user, current["paciente_id"]):
                    return
                if not require_patient_access(self, conn, user, data.get("paciente_id")):
                    return
                if is_psychologist(user):
                    data["profissional_id"] = user.get("profissional_id")
                conn.execute(
                    """
                    UPDATE contratos
                    SET paciente_id = ?, profissional_id = ?, titulo = ?, conteudo = ?, status = ?, data = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        data.get("paciente_id") or None,
                        data.get("profissional_id") or None,
                        data.get("titulo", "Contrato de Prestacao de Servicos Psicologicos"),
                        data.get("conteudo", ""),
                        data.get("status", "Rascunho"),
                        json.dumps(data, ensure_ascii=False),
                        now_iso(),
                        item_id,
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM contratos WHERE id = ?", (item_id,)).fetchone()
            log_action(user, "alterou_contrato", "contratos", item_id)
            self.send_json({"contrato": row_to_record(row)})
            return
        self.send_error_json("Metodo nao permitido.", 405)

    def handle_documentos(self, user: dict[str, Any], item_id: str | None, query: dict[str, list[str]]) -> None:
        if self.command == "GET":
            paciente_id = (query.get("paciente_id", [""])[0] or "").strip()
            with get_conn() as conn:
                if item_id:
                    if is_psychologist(user):
                        row = conn.execute(
                            """
                            SELECT d.*
                            FROM documentos d
                            LEFT JOIN pacientes p ON p.id = d.paciente_id
                            WHERE d.id = ? AND p.profissional_responsavel = ?
                            """,
                            (item_id, user.get("profissional_id")),
                        ).fetchone()
                    else:
                        row = conn.execute("SELECT * FROM documentos WHERE id = ?", (item_id,)).fetchone()
                    if not row:
                        self.send_error_json("Documento nao encontrado.", 404)
                        return
                    self.send_json({"documento": row_to_record(row)})
                    return
                if paciente_id:
                    if not require_patient_access(self, conn, user, paciente_id):
                        return
                    rows = conn.execute("SELECT * FROM documentos WHERE paciente_id = ? ORDER BY created_at DESC", (paciente_id,)).fetchall()
                else:
                    scope_sql, scope_args = patient_scope_filter(user, "p")
                    rows = conn.execute(
                        f"""
                        SELECT d.*, p.nome_completo AS paciente_nome
                        FROM documentos d
                        LEFT JOIN pacientes p ON p.id = d.paciente_id
                        WHERE 1=1{scope_sql}
                        ORDER BY d.created_at DESC
                        LIMIT 150
                        """,
                        scope_args,
                    ).fetchall()
            self.send_json({"documentos": rows_to_records(rows)})
            return

        if self.command != "POST":
            self.send_error_json("Metodo nao permitido.", 405)
            return

        payload = self.read_json()
        paciente_id = payload.get("paciente_id") or None
        with get_conn() as conn:
            if not require_patient_access(self, conn, user, paciente_id):
                return
        file_name = safe_filename(str(payload.get("fileName") or payload.get("arquivo_nome") or "documento"))
        mime_type = str(payload.get("mimeType") or payload.get("mime_type") or mimetypes.guess_type(file_name)[0] or "application/octet-stream")
        encoded = str(payload.get("base64") or payload.get("dataUrl") or "")
        if "," in encoded and encoded.lower().startswith("data:"):
            encoded = encoded.split(",", 1)[1]
        if not encoded:
            self.send_error_json("Arquivo nao enviado.", 422)
            return
        content = base64.b64decode(encoded)
        doc_id = str(uuid.uuid4())
        target_dir = UPLOAD_DIR / (paciente_id or "geral")
        target_dir.mkdir(parents=True, exist_ok=True)
        target_path = target_dir / f"{doc_id}_{file_name}"
        target_path.write_bytes(content)
        created = now_iso()
        data = {
            "paciente_id": paciente_id,
            "tipo": payload.get("tipo", "Outro anexo"),
            "titulo": payload.get("titulo") or file_name,
            "arquivo_nome": file_name,
            "mime_type": mime_type,
            "tamanho": len(content),
            "observacoes": payload.get("observacoes", ""),
        }
        with get_conn() as conn:
            conn.execute(
                """
                INSERT INTO documentos
                    (id, paciente_id, tipo, titulo, arquivo_nome, mime_type, tamanho, caminho, observacoes, data, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    doc_id,
                    paciente_id,
                    data["tipo"],
                    data["titulo"],
                    file_name,
                    mime_type,
                    len(content),
                    public_path(target_path),
                    data["observacoes"],
                    json.dumps(data, ensure_ascii=False),
                    created,
                ),
            )
            conn.commit()
            row = conn.execute("SELECT * FROM documentos WHERE id = ?", (doc_id,)).fetchone()
        log_action(user, "anexou_documento", "documentos", doc_id, {"paciente_id": paciente_id, "tipo": data["tipo"]})
        self.send_json({"documento": row_to_record(row)}, 201)

    def handle_minha_senha(self, user: dict[str, Any]) -> None:
        payload = self.read_json()
        senha_atual = str(payload.get("senha_atual", ""))
        nova_senha = str(payload.get("nova_senha", ""))
        confirmar_senha = str(payload.get("confirmar_senha", ""))
        if len(nova_senha) < 6:
            self.send_error_json("A nova senha deve ter pelo menos 6 caracteres.", 422)
            return
        if nova_senha != confirmar_senha:
            self.send_error_json("A confirmacao da senha nao confere.", 422)
            return
        with get_conn() as conn:
            row = conn.execute(
                "SELECT senha_salt, senha_hash FROM usuarios WHERE id = ?",
                (user.get("id"),),
            ).fetchone()
            if not row or not verify_password(senha_atual, row["senha_salt"], row["senha_hash"]):
                self.send_error_json("Senha atual incorreta.", 401)
                return
            salt, digest = hash_password(nova_senha)
            conn.execute(
                "UPDATE usuarios SET senha_salt = ?, senha_hash = ?, updated_at = ? WHERE id = ?",
                (salt, digest, now_iso(), user.get("id")),
            )
            conn.commit()
        log_action(user, "alterou_propria_senha", "usuarios", user.get("id"))
        self.send_json({"ok": True})

    def handle_usuarios(self, user: dict[str, Any], item_id: str | None, query: dict[str, list[str]]) -> None:
        if not is_admin_like(user):
            self.send_error_json("Este perfil nao pode gerenciar usuarios.", 403)
            return
        if self.command == "GET":
            with get_conn() as conn:
                rows = conn.execute(
                    "SELECT id, nome, usuario, email, perfil, profissional_id, status, created_at, updated_at FROM usuarios ORDER BY nome"
                ).fetchall()
            self.send_json({"usuarios": [dict(row) for row in rows]})
            return
        payload = self.read_json()
        if self.command == "POST":
            senha = payload.get("senha") or "clinica123"
            salt, digest = hash_password(str(senha))
            item_id = str(uuid.uuid4())
            created = now_iso()
            with get_conn() as conn:
                conn.execute(
                    """
                    INSERT INTO usuarios
                        (id, nome, usuario, email, perfil, profissional_id, senha_salt, senha_hash, status, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        item_id,
                        payload.get("nome", ""),
                        payload.get("usuario", ""),
                        payload.get("email", ""),
                        payload.get("perfil", "Recepção"),
                        payload.get("profissional_id") or None,
                        salt,
                        digest,
                        payload.get("status", "Ativo"),
                        created,
                        created,
                    ),
                )
                conn.commit()
            log_action(user, "criou_usuario", "usuarios", item_id)
            self.send_json({"ok": True, "id": item_id}, 201)
            return
        if self.command == "PUT" and item_id:
            with get_conn() as conn:
                conn.execute(
                    """
                    UPDATE usuarios
                    SET nome = ?, usuario = ?, email = ?, perfil = ?, profissional_id = ?, status = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        payload.get("nome", ""),
                        payload.get("usuario", ""),
                        payload.get("email", ""),
                        payload.get("perfil", "Recepção"),
                        payload.get("profissional_id") or None,
                        payload.get("status", "Ativo"),
                        now_iso(),
                        item_id,
                    ),
                )
                if payload.get("senha"):
                    salt, digest = hash_password(str(payload.get("senha")))
                    conn.execute("UPDATE usuarios SET senha_salt = ?, senha_hash = ? WHERE id = ?", (salt, digest, item_id))
                conn.commit()
            log_action(user, "alterou_usuario", "usuarios", item_id)
            self.send_json({"ok": True})
            return
        if self.command == "DELETE" and item_id:
            if item_id == user.get("id"):
                self.send_error_json("Voce nao pode excluir o proprio usuario logado.", 422)
                return
            with get_conn() as conn:
                target = conn.execute("SELECT id, nome, perfil FROM usuarios WHERE id = ?", (item_id,)).fetchone()
                if not target:
                    self.send_error_json("Usuario nao encontrado.", 404)
                    return
                if target["perfil"] == "Administrador":
                    admin_count = conn.execute(
                        "SELECT COUNT(*) FROM usuarios WHERE perfil = 'Administrador' AND status = 'Ativo'"
                    ).fetchone()[0]
                    if admin_count <= 1:
                        self.send_error_json("Nao e possivel excluir o ultimo administrador ativo.", 422)
                        return
                conn.execute("DELETE FROM usuarios WHERE id = ?", (item_id,))
                conn.commit()
            log_action(user, "excluiu_usuario", "usuarios", item_id, {"nome": target["nome"]})
            self.send_json({"ok": True})
            return
        self.send_error_json("Metodo nao permitido.", 405)

    def handle_configuracoes(self, user: dict[str, Any] | None, public: bool = False) -> None:
        if self.command == "GET":
            with get_conn() as conn:
                row = conn.execute("SELECT valor, updated_at FROM configuracoes WHERE chave = 'clinica'").fetchone()
            config = parse_json_field(row["valor"] if row else "{}")
            if public:
                config = {
                    "nome_clinica": config.get("nome_clinica", "ClínicaPsi"),
                    "subtitulo": config.get("subtitulo", "Gestão interna de pacientes"),
                    "logo_data_url": config.get("logo_data_url", ""),
                }
            self.send_json({"configuracoes": config, "updated_at": row["updated_at"] if row else None})
            return

        if self.command == "PUT":
            if not user or not is_admin_like(user):
                self.send_error_json("Este perfil nao pode alterar as configuracoes.", 403)
                return
            payload = self.read_json()
            config = payload.get("configuracoes") if isinstance(payload.get("configuracoes"), dict) else payload
            allowed = {
                "nome_clinica",
                "subtitulo",
                "telefone",
                "whatsapp",
                "email",
                "cnpj",
                "endereco",
                "cidade",
                "estado",
                "site",
                "observacoes",
                "logo_data_url",
            }
            clean = {key: config.get(key, "") for key in allowed}
            if not clean.get("nome_clinica"):
                clean["nome_clinica"] = "ClínicaPsi"
            with get_conn() as conn:
                conn.execute(
                    """
                    INSERT INTO configuracoes (chave, valor, updated_at)
                    VALUES ('clinica', ?, ?)
                    ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, updated_at = excluded.updated_at
                    """,
                    (json.dumps(clean, ensure_ascii=False), now_iso()),
                )
                conn.commit()
            log_action(user, "alterou_configuracoes", "configuracoes", "clinica")
            self.send_json({"configuracoes": clean})
            return

        self.send_error_json("Metodo nao permitido.", 405)

    def handle_disponibilidades(self, user: dict[str, Any], item_id: str | None, query: dict[str, list[str]]) -> None:
        if self.command == "GET":
            profissional_id = (query.get("profissional_id", [""])[0] or "").strip()
            mes = (query.get("mes", [""])[0] or "").strip()
            if is_psychologist(user):
                if not user.get("profissional_id"):
                    self.send_json({"disponibilidades": []})
                    return
                profissional_id = user.get("profissional_id")
            sql = """
                SELECT d.*, pr.nome AS profissional_nome, pr.crp AS profissional_crp
                FROM disponibilidades d
                LEFT JOIN profissionais pr ON pr.id = d.profissional_id
                WHERE 1=1
            """
            args: list[Any] = []
            if item_id:
                sql += " AND d.id = ?"
                args.append(item_id)
            if profissional_id:
                sql += " AND d.profissional_id = ?"
                args.append(profissional_id)
            if mes:
                sql += " AND substr(d.data, 1, 7) = ?"
                args.append(mes[:7])
            sql += " ORDER BY d.data, d.inicio, pr.nome"
            with get_conn() as conn:
                rows = conn.execute(sql, args).fetchall()
            self.send_json({"disponibilidades": [dict(row) for row in rows]})
            return

        if self.command in {"POST", "PUT", "DELETE"} and not is_admin_like(user):
            self.send_error_json("Este perfil nao pode alterar agenda de trabalho.", 403)
            return

        if self.command == "POST":
            payload = self.read_json()
            item_id = str(uuid.uuid4())
            created = now_iso()
            with get_conn() as conn:
                conn.execute(
                    """
                    INSERT INTO disponibilidades
                        (id, profissional_id, data, inicio, fim, observacoes, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        item_id,
                        payload.get("profissional_id"),
                        payload.get("data"),
                        payload.get("inicio"),
                        payload.get("fim"),
                        payload.get("observacoes", ""),
                        created,
                        created,
                    ),
                )
                conn.commit()
            log_action(user, "criou_disponibilidade", "disponibilidades", item_id)
            self.send_json({"ok": True, "id": item_id}, 201)
            return

        if self.command == "PUT" and item_id:
            payload = self.read_json()
            with get_conn() as conn:
                conn.execute(
                    """
                    UPDATE disponibilidades
                    SET profissional_id = ?, data = ?, inicio = ?, fim = ?, observacoes = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        payload.get("profissional_id"),
                        payload.get("data"),
                        payload.get("inicio"),
                        payload.get("fim"),
                        payload.get("observacoes", ""),
                        now_iso(),
                        item_id,
                    ),
                )
                conn.commit()
            log_action(user, "alterou_disponibilidade", "disponibilidades", item_id)
            self.send_json({"ok": True})
            return

        if self.command == "DELETE" and item_id:
            with get_conn() as conn:
                conn.execute("DELETE FROM disponibilidades WHERE id = ?", (item_id,))
                conn.commit()
            log_action(user, "excluiu_disponibilidade", "disponibilidades", item_id)
            self.send_json({"ok": True})
            return

        self.send_error_json("Metodo nao permitido.", 405)

    def handle_logs(self, query: dict[str, list[str]]) -> None:
        limit = int((query.get("limit", ["100"])[0] or "100"))
        limit = max(1, min(limit, 500))
        with get_conn() as conn:
            rows = conn.execute("SELECT * FROM logs_acesso ORDER BY created_at DESC LIMIT ?", (limit,)).fetchall()
        self.send_json({"logs": [dict(row) for row in rows]})

    def serve_static(self, path: str) -> None:
        if path in {"", "/"}:
            path = "/index.html"
        rel = unquote(path).lstrip("/")
        target = (WEB_DIR / rel).resolve()
        if not str(target).startswith(str(WEB_DIR.resolve())) or not target.exists() or target.is_dir():
            asset = Path(rel).name
            target = WEB_DIR / asset if asset in {"index.html", "styles.css", "app.js"} else WEB_DIR / "index.html"
        content = target.read_bytes()
        mime = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        self.send_response(200)
        self.send_header("Content-Type", mime + ("; charset=utf-8" if mime.startswith("text/") or mime == "application/javascript" else ""))
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def serve_upload(self, path: str) -> None:
        upload_index = path.find("/uploads/")
        rel = unquote(path[upload_index:] if upload_index >= 0 else path).lstrip("/")
        target = (APP_DIR / rel).resolve()
        if not str(target).startswith(str(UPLOAD_DIR.resolve())) or not target.exists() or target.is_dir():
            self.send_error(404)
            return
        content = target.read_bytes()
        mime = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)


def main() -> None:
    init_db()
    server = ThreadingHTTPServer((HOST, PORT), ClinicHandler)
    print(f"Sistema da clinica rodando em http://{HOST}:{PORT}")
    print(f"Banco de dados: {DB_PATH}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor encerrado.")


if __name__ == "__main__":
    main()

