"""Makes the Inkline Android release key (PKCS12) in ~/.inkline, unless one already exists.
Prints nothing secret."""
import datetime
import secrets
from pathlib import Path

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.serialization import pkcs12
from cryptography.x509.oid import NameOID

D = Path.home() / ".inkline"
KS, INFO = D / "inkline-release.p12", D / "inkline-release-password.txt"
ALIAS = "inkline"
D.mkdir(exist_ok=True)
if KS.exists():
    raise SystemExit(f"{KS} already exists; not replacing it (updates need the same key).")

pw = secrets.token_urlsafe(24)
key = rsa.generate_private_key(public_exponent=65537, key_size=4096)
name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "Inkline"), x509.NameAttribute(NameOID.ORGANIZATION_NAME, "e1caro")])
now = datetime.datetime.now(datetime.timezone.utc)
cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
        .serial_number(x509.random_serial_number()).not_valid_before(now - datetime.timedelta(days=1))
        .not_valid_after(now + datetime.timedelta(days=365 * 40)).sign(key, hashes.SHA256()))
KS.write_bytes(pkcs12.serialize_key_and_certificates(
    ALIAS.encode(), key, cert, None, serialization.BestAvailableEncryption(pw.encode())))
INFO.write_text(
    "Inkline Android release key. Keep this file and inkline-release.p12 together and backed up.\n"
    "Losing them means phones must uninstall Inkline before installing a build signed with a new key.\n"
    f"alias: {ALIAS}\npassword: {pw}\n", encoding="utf-8")
print("wrote", KS, "and", INFO.name)
