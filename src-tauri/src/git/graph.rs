//! Building the commit graph from a repository.

use std::collections::HashMap;

use git2::{Oid, Repository, Sort};

use crate::error::AppResult;
use crate::models::{CommitGraph, GraphCommit, RefKind, RefLabel};

/// Default maximum number of commits returned for the graph.
pub const DEFAULT_LIMIT: usize = 1000;

/// Build the commit graph, walking from all branch, remote and tag tips.
///
/// Commits are returned in topological order, newest first, capped at `limit`
/// (falling back to [`DEFAULT_LIMIT`] when `None`). Each commit carries its
/// parent hashes and any references that decorate it.
///
/// # Errors
///
/// Returns an error if the revision walk or object lookups fail.
pub fn commit_graph(repo: &Repository, limit: Option<usize>) -> AppResult<CommitGraph> {
    let limit = limit.unwrap_or(DEFAULT_LIMIT);
    let head = head_oid(repo);

    if repo.is_empty()? {
        return Ok(CommitGraph {
            commits: Vec::new(),
            head: None,
        });
    }

    let decorations = collect_decorations(repo, head.as_ref());

    let mut revwalk = repo.revwalk()?;
    revwalk.set_sorting(Sort::TOPOLOGICAL | Sort::TIME)?;
    push_all_tips(repo, &mut revwalk)?;

    let mut commits = Vec::new();
    for oid_result in revwalk {
        if commits.len() >= limit {
            break;
        }
        let oid = oid_result?;
        let commit = repo.find_commit(oid)?;

        let author = commit.author();
        let summary = commit.summary().unwrap_or("").to_string();
        let parents = commit.parent_ids().map(|p| p.to_string()).collect();

        commits.push(GraphCommit {
            id: oid.to_string(),
            short_id: short_id(repo, oid),
            summary,
            author_name: author.name().unwrap_or("").to_string(),
            author_email: author.email().unwrap_or("").to_string(),
            timestamp_ms: author.when().seconds() * 1000,
            parents,
            refs: decorations.get(&oid).cloned().unwrap_or_default(),
        });
    }

    Ok(CommitGraph {
        commits,
        head: head.map(|oid| oid.to_string()),
    })
}

/// Resolve the commit `HEAD` currently points to, if any.
fn head_oid(repo: &Repository) -> Option<Oid> {
    repo.head().ok().and_then(|head| head.target())
}

/// Abbreviate a commit id, falling back to the first 7 characters.
fn short_id(repo: &Repository, oid: Oid) -> String {
    repo.find_object(oid, None)
        .ok()
        .and_then(|obj| obj.short_id().ok())
        .and_then(|buf| buf.as_str().map(str::to_string))
        .unwrap_or_else(|| oid.to_string()[..7].to_string())
}

/// Push every branch, remote-tracking branch and tag tip onto the walk.
fn push_all_tips(repo: &Repository, revwalk: &mut git2::Revwalk<'_>) -> AppResult<()> {
    let references = repo.references()?;
    for reference in references.flatten() {
        if let Some(oid) = reference
            .peel_to_commit()
            .ok()
            .map(|commit| commit.id())
            .or_else(|| reference.target())
        {
            // Ignore individual push failures (e.g. dangling refs).
            let _ = revwalk.push(oid);
        }
    }

    if let Some(oid) = head_oid(repo) {
        let _ = revwalk.push(oid);
    }

    Ok(())
}

/// Map each commit oid to the references decorating it.
fn collect_decorations(repo: &Repository, head: Option<&Oid>) -> HashMap<Oid, Vec<RefLabel>> {
    let mut map: HashMap<Oid, Vec<RefLabel>> = HashMap::new();

    let head_branch_name = repo
        .head()
        .ok()
        .filter(|h| h.is_branch())
        .and_then(|h| h.shorthand().map(str::to_string));

    let references = match repo.references() {
        Ok(refs) => refs,
        Err(_) => return map,
    };

    for reference in references.flatten() {
        let Some(oid) = reference
            .peel_to_commit()
            .ok()
            .map(|commit| commit.id())
            .or_else(|| reference.target())
        else {
            continue;
        };

        let shorthand = reference.shorthand().unwrap_or("").to_string();
        if shorthand.is_empty() || shorthand == "HEAD" {
            continue;
        }

        let (kind, is_head) = if reference.is_branch() {
            let is_head = head_branch_name.as_deref() == Some(shorthand.as_str());
            (RefKind::LocalBranch, is_head)
        } else if reference.is_remote() {
            (RefKind::RemoteBranch, false)
        } else if reference.is_tag() {
            (RefKind::Tag, false)
        } else {
            continue;
        };

        map.entry(oid).or_default().push(RefLabel {
            name: shorthand,
            kind,
            is_head,
        });
    }

    // Attach a detached-HEAD marker when HEAD is not on any branch.
    if head_branch_name.is_none() {
        if let Some(head_oid) = head {
            map.entry(*head_oid).or_default().push(RefLabel {
                name: "HEAD".to_string(),
                kind: RefKind::Head,
                is_head: true,
            });
        }
    }

    map
}
