//! Integration tests for commit graph construction.

mod common;

use mitrium_lib::git::graph;
use mitrium_lib::models::RefKind;

#[test]
fn graph_is_empty_for_empty_repository() {
    let test = common::init_empty();
    let result = graph::commit_graph(&test.repo, None).expect("graph");
    assert!(result.commits.is_empty());
    assert!(result.head.is_none());
}

#[test]
fn graph_returns_commits_newest_first() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "1", "feat: first");
    common::commit_file(&test, "a.txt", "2", "feat: second");
    let third = common::commit_file(&test, "a.txt", "3", "feat: third");

    let result = graph::commit_graph(&test.repo, None).expect("graph");
    assert_eq!(result.commits.len(), 3);
    assert_eq!(result.commits[0].summary, "feat: third");
    assert_eq!(result.commits[0].id, third.to_string());
    assert_eq!(result.head, Some(third.to_string()));
}

#[test]
fn graph_records_parent_hashes() {
    let test = common::init_empty();
    let first = common::commit_file(&test, "a.txt", "1", "feat: first");
    common::commit_file(&test, "a.txt", "2", "feat: second");

    let result = graph::commit_graph(&test.repo, None).expect("graph");
    let second = &result.commits[0];
    assert_eq!(second.parents, vec![first.to_string()]);
    let root = &result.commits[1];
    assert!(root.parents.is_empty());
}

#[test]
fn graph_decorates_head_branch() {
    let test = common::init_empty();
    common::commit_file(&test, "a.txt", "1", "feat: first");

    let result = graph::commit_graph(&test.repo, None).expect("graph");
    let tip = &result.commits[0];
    let head_ref = tip
        .refs
        .iter()
        .find(|r| r.kind == RefKind::LocalBranch)
        .expect("a local branch decoration");
    assert!(head_ref.is_head);
    assert!(head_ref.name == "main" || head_ref.name == "master");
}

#[test]
fn graph_decorates_tags() {
    let test = common::init_empty();
    let oid = common::commit_file(&test, "a.txt", "1", "feat: first");
    let commit = test.repo.find_commit(oid).expect("commit");
    test.repo
        .tag_lightweight("v1.0", commit.as_object(), false)
        .expect("create tag");

    let result = graph::commit_graph(&test.repo, None).expect("graph");
    let tip = &result.commits[0];
    assert!(tip
        .refs
        .iter()
        .any(|r| r.kind == RefKind::Tag && r.name == "v1.0"));
}

#[test]
fn graph_respects_limit() {
    let test = common::init_empty();
    for i in 0..5 {
        common::commit_file(&test, "a.txt", &i.to_string(), &format!("feat: c{i}"));
    }
    let result = graph::commit_graph(&test.repo, Some(2)).expect("graph");
    assert_eq!(result.commits.len(), 2);
}

#[test]
fn graph_includes_commits_from_multiple_branches() {
    let test = common::init_empty();
    let base = common::commit_file(&test, "a.txt", "1", "feat: base");

    // Create a feature branch from base and commit on it.
    let base_commit = test.repo.find_commit(base).expect("base commit");
    test.repo
        .branch("feature", &base_commit, false)
        .expect("create branch");
    test.repo
        .set_head("refs/heads/feature")
        .expect("checkout feature");
    common::commit_file(&test, "b.txt", "feature", "feat: feature work");

    let result = graph::commit_graph(&test.repo, None).expect("graph");
    let summaries: Vec<&str> = result.commits.iter().map(|c| c.summary.as_str()).collect();
    assert!(summaries.contains(&"feat: base"));
    assert!(summaries.contains(&"feat: feature work"));
}
