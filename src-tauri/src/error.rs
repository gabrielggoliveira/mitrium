//! Application error type shared across the backend.
//!
//! Every Tauri command returns [`Result<T, AppError>`](AppResult). The error is
//! serialized to a stable, frontend-friendly shape carrying a machine-readable
//! [`kind`](ErrorKind) and a human-readable message.

use serde::{Serialize, Serializer};

/// Convenience alias for results returned by backend operations.
pub type AppResult<T> = Result<T, AppError>;

/// Machine-readable category for an [`AppError`].
///
/// The frontend can branch on this to present tailored feedback without
/// parsing message strings.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum ErrorKind {
    /// The requested repository or object could not be found.
    NotFound,
    /// A path is invalid, missing, or not a Git repository.
    InvalidPath,
    /// Authentication with a remote failed.
    Authentication,
    /// A network or transport-level failure occurred.
    Network,
    /// The operation conflicts with the current repository state.
    Conflict,
    /// The arguments supplied by the caller were invalid.
    InvalidInput,
    /// An underlying Git operation failed.
    Git,
    /// An input/output error occurred.
    Io,
    /// Any other, uncategorized failure.
    Internal,
}

/// The unified error type for all backend operations.
#[derive(Debug, thiserror::Error)]
pub enum AppError {
    /// The requested resource could not be found.
    #[error("not found: {0}")]
    NotFound(String),

    /// A path is invalid or is not a Git repository.
    #[error("invalid path: {0}")]
    InvalidPath(String),

    /// Authentication with a remote failed.
    #[error("authentication failed: {0}")]
    Authentication(String),

    /// A network or transport-level failure occurred.
    #[error("network error: {0}")]
    Network(String),

    /// The operation conflicts with the current repository state.
    #[error("conflict: {0}")]
    Conflict(String),

    /// The arguments supplied by the caller were invalid.
    #[error("invalid input: {0}")]
    InvalidInput(String),

    /// An underlying Git operation failed.
    #[error("git error: {0}")]
    Git(String),

    /// An input/output error occurred.
    #[error("io error: {0}")]
    Io(String),

    /// Any other, uncategorized failure.
    #[error("internal error: {0}")]
    Internal(String),
}

impl AppError {
    /// Return the machine-readable [`ErrorKind`] for this error.
    #[must_use]
    pub fn kind(&self) -> ErrorKind {
        match self {
            AppError::NotFound(_) => ErrorKind::NotFound,
            AppError::InvalidPath(_) => ErrorKind::InvalidPath,
            AppError::Authentication(_) => ErrorKind::Authentication,
            AppError::Network(_) => ErrorKind::Network,
            AppError::Conflict(_) => ErrorKind::Conflict,
            AppError::InvalidInput(_) => ErrorKind::InvalidInput,
            AppError::Git(_) => ErrorKind::Git,
            AppError::Io(_) => ErrorKind::Io,
            AppError::Internal(_) => ErrorKind::Internal,
        }
    }
}

/// Serialized representation sent to the frontend.
#[derive(Serialize)]
struct SerializedError<'a> {
    kind: ErrorKind,
    message: &'a str,
}

impl Serialize for AppError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        let message = self.to_string();
        let payload = SerializedError {
            kind: self.kind(),
            message: &message,
        };
        payload.serialize(serializer)
    }
}

impl From<git2::Error> for AppError {
    fn from(error: git2::Error) -> Self {
        use git2::ErrorClass;
        use git2::ErrorCode;

        match (error.code(), error.class()) {
            (ErrorCode::NotFound, _) => AppError::NotFound(error.message().to_string()),
            (ErrorCode::Auth, _) | (_, ErrorClass::Ssh) => {
                AppError::Authentication(error.message().to_string())
            }
            (_, ErrorClass::Net) | (_, ErrorClass::Http) => {
                AppError::Network(error.message().to_string())
            }
            (ErrorCode::Conflict, _) | (ErrorCode::Unmerged, _) | (ErrorCode::MergeConflict, _) => {
                AppError::Conflict(error.message().to_string())
            }
            _ => AppError::Git(error.message().to_string()),
        }
    }
}

impl From<std::io::Error> for AppError {
    fn from(error: std::io::Error) -> Self {
        AppError::Io(error.to_string())
    }
}

impl From<serde_json::Error> for AppError {
    fn from(error: serde_json::Error) -> Self {
        AppError::Internal(error.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_each_variant_to_its_kind() {
        assert_eq!(AppError::NotFound("x".into()).kind(), ErrorKind::NotFound);
        assert_eq!(
            AppError::InvalidPath("x".into()).kind(),
            ErrorKind::InvalidPath
        );
        assert_eq!(
            AppError::Authentication("x".into()).kind(),
            ErrorKind::Authentication
        );
        assert_eq!(AppError::Network("x".into()).kind(), ErrorKind::Network);
        assert_eq!(AppError::Conflict("x".into()).kind(), ErrorKind::Conflict);
        assert_eq!(
            AppError::InvalidInput("x".into()).kind(),
            ErrorKind::InvalidInput
        );
        assert_eq!(AppError::Git("x".into()).kind(), ErrorKind::Git);
        assert_eq!(AppError::Io("x".into()).kind(), ErrorKind::Io);
        assert_eq!(AppError::Internal("x".into()).kind(), ErrorKind::Internal);
    }

    #[test]
    fn serializes_to_kind_and_message() {
        let error = AppError::NotFound("repository".into());
        let json = serde_json::to_value(&error).expect("serialization should succeed");
        assert_eq!(json["kind"], "notFound");
        assert_eq!(json["message"], "not found: repository");
    }

    #[test]
    fn converts_git_not_found_error() {
        let git_error = git2::Error::new(
            git2::ErrorCode::NotFound,
            git2::ErrorClass::Reference,
            "missing ref",
        );
        let app_error: AppError = git_error.into();
        assert_eq!(app_error.kind(), ErrorKind::NotFound);
    }
}
