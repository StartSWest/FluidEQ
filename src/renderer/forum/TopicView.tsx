import { useEffect, useRef, useState } from 'react';
import {
  FORUM_TITLE_MAX,
  type IForumComment,
  type IForumTopic,
} from 'common/forum/forumTypes';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import { boardName } from './boardNames';
import ForumGlyph, { boardGlyph } from './ForumGlyph';
import { ForumLoadingLayer, ThreadLoading } from './ForumLoading';
import DeletePresetPostDialog from './DeletePresetPostDialog';
import ForumPost from './ForumPost';
import {
  backToList,
  editTitle,
  type IForumState,
  loadMoreComments,
  NEW_BOARD,
  openTopic,
  refreshForum,
  reply,
  signIn,
} from './forumStore';
import { commentDraftKey, readDraft, threadDraftKey } from './forumDrafts';
import { isPostNew } from './forumUnread';
import { IssueFoot, IssueLabels, IssueState } from './IssueParts';
import PostComposer from './PostComposer';

interface ITopicViewProps {
  forum: IForumState;
}

/** Who a reply is going to: the thread it files under, and the row it opened from. */
interface IReplyTarget {
  row: string;
  threadId: string;
  login?: string;
}

/**
 * One topic: the opening post, the conversation under it, and the box to
 * join it — all on the surface where the thread is read, never behind a
 * dialog.
 */
export default function TopicView({ forum }: ITopicViewProps) {
  const { t, locale } = useTranslation();
  const [replyingTo, setReplyingTo] = useState<IReplyTarget | undefined>();
  const [editingTitle, setEditingTitle] = useState(false);
  const [askingDelete, setAskingDelete] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const { topic } = forum;

  // A reply left half-written under a comment opens again with the thread,
  // so it is found where it was left rather than hidden behind its button.
  const openedTopic = topic?.id;
  useEffect(() => {
    if (!topic || topic.id !== openedTopic) {
      return;
    }
    const waiting = topic.comments.find(
      (comment) =>
        readDraft(commentDraftKey(topic.id, comment.threadId)) !== '',
    );
    setReplyingTo(
      waiting ? { row: waiting.id, threadId: waiting.threadId } : undefined,
    );
    // Once per thread opened: a reload of the same thread keeps what is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by the thread's id alone; the comments reloading must not reopen a box the reader closed.
  }, [openedTopic]);
  const signedIn = forum.auth.status === 'signed-in';

  const listLabel = (() => {
    if (forum.search) {
      return `“${forum.search}”`;
    }
    if (forum.board === NEW_BOARD) {
      return t('forum.new');
    }
    return forum.board
      ? boardName(forum.board, forum.boards, t)
      : t('forum.allTopics');
  })();

  const bar = (
    <header className="forum__thread-bar">
      <button type="button" className="forum__back" onClick={backToList}>
        <ForumGlyph name="back" />
        {t('forum.backTo', { board: listLabel })}
      </button>
      <span className="forum__head-actions">
        <button
          type="button"
          className={`forum__icon-button${forum.topicStatus === 'loading' ? ' is-busy' : ''}`}
          aria-label={t('forum.refresh')}
          title={t('forum.refresh')}
          onClick={() => {
            refreshForum().catch(() => undefined);
          }}
        >
          <ForumGlyph name="refresh" />
        </button>
        {topic?.url && (
          <a
            className="button small subtle forum__github-link"
            href={topic.url}
            target="_blank"
            rel="noreferrer noopener"
          >
            <ForumGlyph name="external" />
            {t('forum.openOnGithub')}
          </a>
        )}
      </span>
    </header>
  );

  // The placeholder layer is the stage's second child in both branches
  // below, so React keeps it — and its fade — while the thread replaces the
  // wait under it.
  const placeholder = (
    <ForumLoadingLayer loading={!topic && forum.topicStatus !== 'error'}>
      <ThreadLoading />
    </ForumLoadingLayer>
  );

  if (!topic) {
    const failed = forum.topicStatus === 'error';
    return (
      <div className="forum__thread-view">
        {bar}
        <div className="forum__stage">
          {failed ? (
            <div className="community__empty">
              <span className="community__empty-mark" aria-hidden="true">
                <ForumGlyph name="threads" />
              </span>
              <p className="community__empty-title">
                {t('forum.error.not_found')}
              </p>
              {forum.view.kind === 'topic' && (
                <button
                  type="button"
                  className="button small subtle"
                  onClick={() => {
                    if (forum.view.kind === 'topic') {
                      openTopic(forum.view.number);
                    }
                  }}
                >
                  {t('forum.retry')}
                </button>
              )}
            </div>
          ) : (
            <div className="forum__scroll" />
          )}
          {placeholder}
        </div>
      </div>
    );
  }

  // An issue takes a comment here only where the sign-in's GitHub App may
  // write issues (`canComment`, asked of GitHub by main); otherwise it is
  // answered on GitHub (`IssueFoot`).
  const canReply =
    signedIn &&
    !topic.locked &&
    (!topic.issue || topic.issue.canComment === true);
  // What came after the reader last looked, their own words aside: those
  // they have read by writing them.
  const viewer =
    forum.auth.status === 'signed-in' ? forum.auth.viewer.login : undefined;
  const isNew = (post: { createdAt: string; author: { login: string } }) =>
    post.author.login !== viewer &&
    isPostNew(post.createdAt, forum.openedReadAt);
  const newComments = topic.comments.filter(
    (comment) => isNew(comment) || comment.replies.some(isNew),
  );
  const newCount = topic.comments.reduce(
    (sum, comment) =>
      sum + (isNew(comment) ? 1 : 0) + comment.replies.filter(isNew).length,
    0,
  );
  const answer = topic.comments.find((comment) => comment.isAnswer);
  const replyTo = (target: IReplyTarget) => () => setReplyingTo(target);

  return (
    <div className="forum__thread-view">
      {bar}
      <div className="forum__stage">
        <div className="forum__scroll forum__thread" key={topic.number}>
          <div className="forum__thread-head">
            <div className="forum__thread-chips">
              <span className="forum__chip">
                <ForumGlyph name={boardGlyph(topic.board)} />
                {boardName(topic.board, forum.boards, t)}
              </span>
              {topic.issue && (
                <>
                  <IssueState issue={topic.issue} />
                  <IssueLabels issue={topic.issue} />
                </>
              )}
              {answer && (
                <button
                  type="button"
                  className="forum__chip forum__chip--answer"
                  onClick={() =>
                    document
                      .getElementById(`forum-comment-${answer.id}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }
                >
                  <ForumGlyph name="answer" />
                  {t('forum.topic.answered')}
                </button>
              )}
              {newComments.length > 0 && (
                <button
                  type="button"
                  className="forum__chip forum__chip--new"
                  onClick={() =>
                    document
                      .getElementById(`forum-comment-${newComments[0].id}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                >
                  {t('forum.thread.newReplies', { count: newCount })}
                </button>
              )}
              {topic.locked && (
                <span className="forum__chip forum__chip--quiet">
                  <Glyph name="lock" />
                  {t('forum.topic.locked')}
                </span>
              )}
            </div>
            {editingTitle ? (
              <TitleEditor
                topic={topic}
                onDone={() => setEditingTitle(false)}
              />
            ) : (
              <h2 className="forum__thread-title">
                {topic.title}
                {topic.canEditTitle && (
                  <button
                    type="button"
                    className="forum__icon-button forum__title-edit"
                    aria-label={t('forum.thread.editTitle')}
                    title={t('forum.thread.editTitle')}
                    onClick={() => setEditingTitle(true)}
                  >
                    <ForumGlyph name="edit" />
                  </button>
                )}
              </h2>
            )}
          </div>

          <ForumPost
            post={topic.post}
            kind={topic.postKind}
            topicAuthor={topic.author.login}
            className="forum-post--opening"
            topicNumber={topic.number}
            isNew={isNew(topic.post)}
            onDeleteTopic={
              topic.canDeleteOwnPreset ? () => setAskingDelete(true) : undefined
            }
            onReply={
              canReply
                ? () => {
                    bottom.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'end',
                    });
                    bottom.current?.querySelector('textarea')?.focus();
                  }
                : undefined
            }
          />

          <div className="forum__replies-head">
            <span>{t('forum.thread.replies')}</span>
            <span className="forum__count">
              {new Intl.NumberFormat(locale).format(topic.commentTotal)}
            </span>
          </div>

          {topic.comments.length === 0 ? (
            <div className="forum__no-replies">
              <p className="community__empty-title">
                {t('forum.thread.noReplies')}
              </p>
              <p className="community__empty-hint">
                {t('forum.thread.noRepliesHint')}
              </p>
            </div>
          ) : (
            <ol className="forum__comments">
              {topic.comments.map((comment) => (
                <CommentItem
                  key={comment.id}
                  topic={topic}
                  comment={comment}
                  isNew={isNew}
                  replyingTo={
                    replyingTo?.row === comment.id ? replyingTo : undefined
                  }
                  onReply={canReply ? replyTo : undefined}
                  onCloseReply={() => setReplyingTo(undefined)}
                />
              ))}
            </ol>
          )}

          {topic.commentsCursor && (
            <button
              type="button"
              className="button small subtle forum__more"
              disabled={forum.topicStatus === 'more'}
              onClick={loadMoreComments}
            >
              {forum.topicStatus === 'more'
                ? t('forum.loading')
                : t('forum.thread.loadMore')}
            </button>
          )}
          {!topic.commentsCursor &&
            topic.commentTotal > topic.comments.length && (
              <a
                className="forum__to-github"
                href={topic.url}
                target="_blank"
                rel="noreferrer noopener"
              >
                {t('forum.thread.moreOnGithub')}
                <ForumGlyph name="external" />
              </a>
            )}

          <div className="forum__thread-foot" ref={bottom}>
            {topic.locked && (
              <p className="forum__notice forum__notice--locked">
                <Glyph name="lock" />
                {t('forum.thread.locked')}
              </p>
            )}
            {canReply && (
              <PostComposer
                label={t('forum.action.reply')}
                placeholder={t('forum.composer.replyPlaceholder')}
                submitLabel={t('forum.composer.postReply')}
                onSubmit={(body) => reply(topic.id, body)}
                draftKey={threadDraftKey(topic.id)}
                githubUrl={topic.url || undefined}
              />
            )}
            {topic.issue && !canReply && <IssueFoot url={topic.url} />}
            {!signedIn &&
              !topic.locked &&
              !topic.issue &&
              forum.auth.status !== 'unconfigured' && (
                <div className="forum__sign-in-prompt">
                  <span>{t('forum.thread.signInToReply')}</span>
                  <button
                    type="button"
                    className="button small"
                    disabled={forum.auth.status === 'signing-in'}
                    onClick={() => {
                      signIn(locale).catch(() => undefined);
                    }}
                  >
                    {t('forum.signIn')}
                  </button>
                </div>
              )}
          </div>
        </div>
        {placeholder}
      </div>
      {askingDelete && topic.canDeleteOwnPreset && (
        <DeletePresetPostDialog
          number={topic.number}
          title={topic.title}
          onClose={() => setAskingDelete(false)}
        />
      )}
    </div>
  );
}

interface ICommentItemProps {
  topic: IForumTopic;
  comment: IForumComment;
  isNew: (post: IForumComment['replies'][number]) => boolean;
  replyingTo?: IReplyTarget;
  onReply?: (target: IReplyTarget) => () => void;
  onCloseReply: () => void;
}

function CommentItem({
  topic,
  comment,
  isNew,
  replyingTo,
  onReply,
  onCloseReply,
}: ICommentItemProps) {
  const { t } = useTranslation();
  return (
    <li className="forum__comment" id={`forum-comment-${comment.id}`}>
      <ForumPost
        post={comment}
        kind="comment"
        topicAuthor={topic.author.login}
        isAnswer={comment.isAnswer}
        isNew={isNew(comment)}
        onReply={onReply?.({ row: comment.id, threadId: comment.threadId })}
      />
      {comment.replies.length > 0 && (
        <ol className="forum__replies">
          {comment.replies.map((nested) => (
            <li key={nested.id}>
              <ForumPost
                post={nested}
                kind="comment"
                topicAuthor={topic.author.login}
                className="forum-post--reply"
                isNew={isNew(nested)}
                // GitHub nests one level: answering a reply is answering the
                // comment it hangs from, addressed to its author by name.
                onReply={onReply?.({
                  row: comment.id,
                  threadId: comment.threadId,
                  login: nested.author.login,
                })}
              />
            </li>
          ))}
        </ol>
      )}
      {comment.replyTotal > comment.replies.length && (
        <a
          className="forum__to-github forum__to-github--nested"
          href={comment.url || topic.url}
          target="_blank"
          rel="noreferrer noopener"
        >
          {t('forum.thread.moreRepliesOnGithub')}
          <ForumGlyph name="external" />
        </a>
      )}
      {replyingTo && (
        <div className="forum__reply-box">
          <PostComposer
            label={t('forum.action.reply')}
            placeholder={t('forum.composer.replyPlaceholder')}
            submitLabel={t('forum.composer.postReply')}
            context={t('forum.composer.replyingTo', {
              login: replyingTo.login ?? comment.author.login,
            })}
            initialBody={replyingTo.login ? `@${replyingTo.login} ` : ''}
            autoFocus
            onSubmit={(body) => reply(topic.id, body, replyingTo.threadId)}
            onCancel={onCloseReply}
            draftKey={commentDraftKey(topic.id, replyingTo.threadId)}
            githubUrl={comment.url || topic.url || undefined}
          />
        </div>
      )}
    </li>
  );
}

function TitleEditor({
  topic,
  onDone,
}: {
  topic: IForumTopic;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(topic.title);
  const [saving, setSaving] = useState(false);
  const ready = title.trim() !== '' && title.trim() !== topic.title;
  const save = async () => {
    if (!ready || saving) {
      return;
    }
    setSaving(true);
    const saved = await editTitle(topic.id, title.trim());
    setSaving(false);
    if (saved) {
      onDone();
    }
  };
  return (
    <form
      className="forum__title-editor"
      onSubmit={(event) => {
        event.preventDefault();
        save().catch(() => undefined);
      }}
    >
      <input
        value={title}
        maxLength={FORUM_TITLE_MAX}
        aria-label={t('forum.compose.titleLabel')}
        // eslint-disable-next-line jsx-a11y/no-autofocus -- opened by pressing the pencil beside the title, so typing goes where the person just pointed.
        autoFocus
        disabled={saving}
        onChange={(event) => setTitle(event.target.value)}
      />
      <button
        type="button"
        className="button small subtle"
        onClick={onDone}
        disabled={saving}
      >
        {t('forum.cancel')}
      </button>
      <button
        type="submit"
        className="button small"
        disabled={!ready || saving}
      >
        {t('forum.save')}
      </button>
    </form>
  );
}
