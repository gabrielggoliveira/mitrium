//! Shared helpers for backend integration tests.
//!
//! Builds throwaway repositories in temporary directories so each test runs
//! against a known, isolated Git state.

use std::fs;
use std::path::Path;

use git2::{Repository, Signature};
use tempfile::TempDir;

/// A temporary repository that is removed when dropped.
pub struct TestRepo {
    /// Keeps the temp directory alive for the lifetime of the test.
    pub dir: TempDir,
    /// The opened repository handle.
    pub repo: Repository,
}

impl TestRepo {
    /// Path to the repository working directory.
    pub fn path(&self) -> &Path {
        self.dir.path()
    }
}

/// Deterministic signature used for every test commit.
pub fn signature() -> Signature<'static> {
    Signature::now("Test User", "test@example.com").expect("valid signature")
}

/// Initialize an empty repository in a fresh temp directory.
pub fn init_empty() -> TestRepo {
    let dir = TempDir::new().expect("temp dir");
    let repo = Repository::init(dir.path()).expect("git init");
    {
        let mut config = repo.config().expect("config");
        config.set_str("user.name", "Test User").expect("set name");
        config
            .set_str("user.email", "test@example.com")
            .expect("set email");
    }
    TestRepo { dir, repo }
}

/// Write `contents` to `name` in the working directory.
pub fn write_file(repo: &TestRepo, name: &str, contents: &str) {
    let path = repo.path().join(name);
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).expect("create parent dirs");
    }
    fs::write(path, contents).expect("write file");
}

/// Stage `name` and create a commit with `message`, returning the new commit
/// id. Chains onto `HEAD` when it exists.
pub fn commit_file(repo: &TestRepo, name: &str, contents: &str, message: &str) -> git2::Oid {
    write_file(repo, name, contents);

    let mut index = repo.repo.index().expect("index");
    index.add_path(Path::new(name)).expect("add path");
    index.write().expect("write index");
    let tree_id = index.write_tree().expect("write tree");
    let tree = repo.repo.find_tree(tree_id).expect("find tree");

    let sig = signature();
    let parents = match repo.repo.head() {
        Ok(head) => {
            let oid = head.target().expect("head target");
            vec![repo.repo.find_commit(oid).expect("parent commit")]
        }
        Err(_) => vec![],
    };
    let parent_refs: Vec<&git2::Commit> = parents.iter().collect();

    repo.repo
        .commit(Some("HEAD"), &sig, &sig, message, &tree, &parent_refs)
        .expect("create commit")
}
