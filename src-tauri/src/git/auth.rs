//! Credential handling for remote Git operations.
//!
//! Builds a [`git2::RemoteCallbacks`] credential resolver that supports SSH
//! agent authentication, SSH key files, HTTPS credential helpers and explicit
//! username/password pairs supplied by the caller.

use git2::{Cred, CredentialType};

/// Optional credentials supplied by the frontend for a remote operation.
#[derive(Debug, Clone, Default)]
pub struct Credentials {
    /// Username for HTTPS basic authentication (e.g. a token's username).
    pub username: Option<String>,
    /// Password or personal-access token for HTTPS basic authentication.
    pub password: Option<String>,
}

/// Build a credential callback closure for the given [`Credentials`].
///
/// The resolver is tried by `git2` for each allowed credential type, in the
/// order the transport requests them. SSH connections prefer the agent; HTTPS
/// connections prefer explicit credentials, then the system credential helper.
pub fn credentials_callback(
    credentials: Credentials,
) -> impl FnMut(&str, Option<&str>, CredentialType) -> Result<Cred, git2::Error> {
    move |url, username_from_url, allowed| {
        if allowed.contains(CredentialType::SSH_KEY) {
            if let Some(username) = username_from_url {
                if let Ok(cred) = Cred::ssh_key_from_agent(username) {
                    return Ok(cred);
                }
            }
        }

        if allowed.contains(CredentialType::USER_PASS_PLAINTEXT) {
            if let (Some(username), Some(password)) =
                (credentials.username.as_ref(), credentials.password.as_ref())
            {
                return Cred::userpass_plaintext(username, password);
            }

            if let Ok(config) = git2::Config::open_default() {
                if let Ok(cred) = Cred::credential_helper(&config, url, username_from_url) {
                    return Ok(cred);
                }
            }
        }

        if allowed.contains(CredentialType::DEFAULT) {
            return Cred::default();
        }

        Err(git2::Error::from_str(
            "no supported authentication method available for this remote",
        ))
    }
}
