
CREATE OR REPLACE FUNCTION public.list_conversation_summaries(
  p_user_id UUID,
  p_character_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  character_id UUID,
  started_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  message_count BIGINT,
  latest_message TEXT
)
LANGUAGE SQL
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    c.id,
    c.character_id,
    c.started_at,
    c.updated_at,
    COALESCE(message_stats.message_count, 0)::BIGINT,
    message_stats.latest_message
  FROM public.conversations AS c

  LEFT JOIN LATERAL (
    SELECT
      COUNT(*) AS message_count,

      (
        SELECT latest.content
        FROM public.conversation_messages AS latest
        WHERE latest.conversation_id = c.id
        ORDER BY latest.created_at DESC, latest.id DESC
        LIMIT 1
      ) AS latest_message

    FROM public.conversation_messages AS messages
    WHERE messages.conversation_id = c.id
  ) AS message_stats ON TRUE

  WHERE
    c.creator_id = (SELECT auth.uid())
    AND c.creator_id = p_user_id
    AND (
      p_character_id IS NULL
      OR c.character_id = p_character_id
    )

  ORDER BY c.started_at DESC, c.id DESC;
$$;

REVOKE ALL ON FUNCTION public.list_conversation_summaries(UUID, UUID)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.list_conversation_summaries(UUID, UUID)
TO authenticated;
