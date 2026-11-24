import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Gamepad2, Share2, Check, Copy, Play } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import ErrorState from '../components/ErrorState.jsx'
import LoadingState from '../components/LoadingState.jsx'
import SnakePreview from '../components/SnakePreview.jsx'
import MatchListItem from '../components/MatchListItem.jsx'
import usePlayer from '../hooks/usePlayer.js'
import useFetch from '../hooks/useFetch.js'
import { getPlayer } from '../services/playerService.js'
import { getMatchesByPlayer } from '../services/matchService.js'
import { formatDate, formatNumber } from '../utils/format.js'
import { createShareUrl, parseShareCode } from '../utils/share.js'

async function loadPlayer(id) {
  const [player, matches] = await Promise.all([getPlayer(id), getMatchesByPlayer(id, 10)])
  return { player, matches }
}

function PlayerDetail() {
  const { playerId: paramPlayerId, shareCode } = useParams()
  const parsedShare = shareCode ? parseShareCode(shareCode) : null
  const playerId = paramPlayerId ?? parsedShare?.playerId ?? null
  const isSharedView = Boolean(shareCode)

  const { player: me } = usePlayer()
  const { data, loading, error, reload } = useFetch(
    playerId ? () => loadPlayer(playerId) : null,
    [playerId],
  )
  const [shared, setShared] = useState(null)

  async function handleShare() {
    if (!playerId) return
    const { url } = createShareUrl(playerId)
    let copied = false
    try {
      await navigator.clipboard.writeText(url)
      copied = true
    } catch {
      copied = false
    }
    setShared({ url, copied })
    if (navigator.share && data?.player) {
      navigator
        .share({
          title: 'Rekor Ularlarilurus',
          text: `Skor terbaik ${data.player.username} di Ularlarilurus: ${formatNumber(data.player.best_score)} poin!`,
          url,
        })
        .catch(() => {})
    }
  }

  const shareAction = playerId ? (
    <button type="button" className="icon-button" onClick={handleShare} aria-label="Bagikan skor terbaik">
      <Share2 size={20} aria-hidden="true" />
    </button>
  ) : null

  let content
  if (!playerId) {
    content = <ErrorState title="Link tidak valid" message="Kode bagikan skor tidak dikenali." />
  } else if (!data && loading) {
    content = <LoadingState message="Memuat data pemain…" />
  } else if (!data && error) {
    content = (
      <ErrorState
        title={error.status === 404 ? 'Pemain tidak ditemukan' : 'Gagal memuat data'}
        error={error}
        onRetry={error.status === 404 ? undefined : reload}
      />
    )
  } else if (data) {
    const { player, matches } = data
    const isMe = Boolean(me && player.id === me.id)
    content = (
      <>
        <section className="card profile-card">
          <SnakePreview skin={player.skin} segments={4} cell={22} />
          <div className="profile-card__text">
            <h2 className="profile-card__name">
              {player.username}
              {isMe && <span className="tag">Kamu</span>}
            </h2>
            <p className="profile-card__meta">
              {player.rank ? `Peringkat #${player.rank}` : 'Belum masuk peringkat'} · skin {player.skin?.name}
            </p>
            <p className="profile-card__meta">Bergabung {formatDate(player.created_at)}</p>
          </div>
        </section>

        {shared && (
          <div className="card share-box" role="status">
            <div className="share-box__head">
              <span className="share-box__title">
                {shared.copied ? 'Link highscore berhasil disalin!' : 'Link highscore siap dibagikan:'}
              </span>
              <button
                type="button"
                className="stat__share"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(shared.url)
                    setShared({ ...shared, copied: true })
                  } catch {
                    // abaikan
                  }
                }}
              >
                {shared.copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {shared.copied ? 'Tersalin' : 'Salin'}
              </button>
            </div>
            <a className="share-box__url" href={shared.url}>
              {shared.url}
            </a>
          </div>
        )}

        <dl className="stat-grid">
          <div className="stat-tile">
            <dt>Skor terbaik</dt>
            <dd>{formatNumber(player.best_score)}</dd>
          </div>
          <div className="stat-tile">
            <dt>Total main</dt>
            <dd>{formatNumber(player.total_games)}</dd>
          </div>
          <div className="stat-tile">
            <dt>Total makanan</dt>
            <dd>{formatNumber(player.total_food)}</dd>
          </div>
          <div className="stat-tile">
            <dt>Rekor dicapai</dt>
            <dd className="stat-tile__small">{player.best_score_at ? formatDate(player.best_score_at) : '–'}</dd>
          </div>
        </dl>

        {isSharedView && (
          <Link to={me ? '/play' : '/'} className="btn btn--primary btn--block">
            <Play size={18} fill="currentColor" aria-hidden="true" />
            {me ? 'Kalahkan skor ini!' : 'Main Ularlarilurus'}
          </Link>
        )}

        <h2 className="section-title">10 match terakhir</h2>
        {matches.length ? (
          <ul className="list">
            {matches.map((match) => (
              <MatchListItem key={match.id} match={match} linkable={Boolean(me)} />
            ))}
          </ul>
        ) : (
          <EmptyState icon={Gamepad2} title="Belum pernah main" message="Pemain ini belum punya riwayat permainan." />
        )}
      </>
    )
  }

  return (
    <div className="page">
      <PageHeader
        title={isSharedView ? 'Highscore Pemain' : 'Detail Pemain'}
        subtitle={parsedShare ? `Kode share #${parsedShare.nonce}` : undefined}
        backTo={me ? '/leaderboard' : '/'}
        action={shareAction}
      />
      {content}
    </div>
  )
}

export default PlayerDetail
