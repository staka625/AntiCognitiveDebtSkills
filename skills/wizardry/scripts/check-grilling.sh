#!/usr/bin/env bash
# Look for an installed "grilling" skill (mattpocock/skills) in the usual skill/plugin locations.
# Prints the SKILL.md path and exits 0 if found; exits 1 otherwise.
set -u
roots=(
  "$PWD/.claude/skills" "$PWD/.agents/skills" "$PWD/.github/skills" "$PWD/.codex/skills" "$PWD/.cursor/skills"
  "$HOME/.claude/skills" "$HOME/.claude/plugins" "$HOME/.agents/skills" "$HOME/.agents/plugins"
  "$HOME/.codex/skills" "$HOME/.codex/plugins" "$HOME/.copilot/skills" "$HOME/.copilot/installed-plugins" "$HOME/.copilot/plugins"
  "$HOME/.cursor/skills" "$HOME/.gemini/skills" "${CODEX_HOME:-$HOME/.codex}/skills"
)
for r in "${roots[@]}"; do
  [ -d "$r" ] || continue
  hit=$(find -L "$r" -maxdepth 8 -path '*/grilling/SKILL.md' 2>/dev/null | head -1)
  if [ -n "$hit" ] && grep -q '^name: *grilling' "$hit"; then echo "$hit"; exit 0; fi
done
exit 1
