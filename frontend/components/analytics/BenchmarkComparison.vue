<script setup lang="ts">
const props = defineProps<{
  orgAvg: {
    avgImpressions: number;
    avgClicks: number;
    avgLikes: number;
    avgComments: number;
    avgEngagement: number;
    postCount: number;
  };
  campaignAvg: {
    avgImpressions: number;
    avgClicks: number;
    avgLikes: number;
    avgComments: number;
    avgEngagement: number;
    postCount: number;
  } | null;
}>();

function delta(campaign: number, org: number): string {
  if (org === 0) return '—';
  const diff = ((campaign - org) / org) * 100;
  return (diff >= 0 ? '+' : '') + diff.toFixed(1) + '%';
}

function deltaClass(campaign: number, org: number): string {
  if (org === 0) return '';
  return campaign >= org ? 'text-success' : 'text-danger';
}
</script>

<template>
  <div class="benchmarks">
    <!-- Org-only view (no campaign selected) -->
    <table v-if="!campaignAvg" class="benchmarks__table">
      <thead>
        <tr>
          <th>Metric</th>
          <th>Org Average</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>Impressions</td><td>{{ orgAvg.avgImpressions.toFixed(0) }}</td></tr>
        <tr><td>Clicks</td><td>{{ orgAvg.avgClicks.toFixed(0) }}</td></tr>
        <tr><td>Likes</td><td>{{ orgAvg.avgLikes.toFixed(0) }}</td></tr>
        <tr><td>Comments</td><td>{{ orgAvg.avgComments.toFixed(0) }}</td></tr>
        <tr><td>Engagement Rate</td><td>{{ (orgAvg.avgEngagement * 100).toFixed(2) }}%</td></tr>
      </tbody>
    </table>
    <p v-if="!campaignAvg" class="text-muted mt-sm" style="font-size: 0.75rem">
      Select a campaign above to compare against these org-wide averages.
    </p>

    <!-- Comparison view (campaign selected) -->
    <table v-if="campaignAvg" class="benchmarks__table">
      <thead>
        <tr>
          <th>Metric</th>
          <th>Campaign Avg</th>
          <th>Org Avg</th>
          <th>Delta</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Impressions</td>
          <td>{{ campaignAvg.avgImpressions.toFixed(0) }}</td>
          <td>{{ orgAvg.avgImpressions.toFixed(0) }}</td>
          <td :class="deltaClass(campaignAvg.avgImpressions, orgAvg.avgImpressions)">
            {{ delta(campaignAvg.avgImpressions, orgAvg.avgImpressions) }}
          </td>
        </tr>
        <tr>
          <td>Clicks</td>
          <td>{{ campaignAvg.avgClicks.toFixed(0) }}</td>
          <td>{{ orgAvg.avgClicks.toFixed(0) }}</td>
          <td :class="deltaClass(campaignAvg.avgClicks, orgAvg.avgClicks)">
            {{ delta(campaignAvg.avgClicks, orgAvg.avgClicks) }}
          </td>
        </tr>
        <tr>
          <td>Likes</td>
          <td>{{ campaignAvg.avgLikes.toFixed(0) }}</td>
          <td>{{ orgAvg.avgLikes.toFixed(0) }}</td>
          <td :class="deltaClass(campaignAvg.avgLikes, orgAvg.avgLikes)">
            {{ delta(campaignAvg.avgLikes, orgAvg.avgLikes) }}
          </td>
        </tr>
        <tr>
          <td>Comments</td>
          <td>{{ campaignAvg.avgComments.toFixed(0) }}</td>
          <td>{{ orgAvg.avgComments.toFixed(0) }}</td>
          <td :class="deltaClass(campaignAvg.avgComments, orgAvg.avgComments)">
            {{ delta(campaignAvg.avgComments, orgAvg.avgComments) }}
          </td>
        </tr>
        <tr>
          <td>Engagement Rate</td>
          <td>{{ (campaignAvg.avgEngagement * 100).toFixed(2) }}%</td>
          <td>{{ (orgAvg.avgEngagement * 100).toFixed(2) }}%</td>
          <td :class="deltaClass(campaignAvg.avgEngagement, orgAvg.avgEngagement)">
            {{ delta(campaignAvg.avgEngagement, orgAvg.avgEngagement) }}
          </td>
        </tr>
      </tbody>
    </table>

    <p class="text-muted mt-sm" style="font-size: 0.75rem">
      Org average based on {{ orgAvg.postCount }} posts{{ campaignAvg ? `, campaign based on ${campaignAvg.postCount} posts` : '' }}.
    </p>
  </div>
</template>

<style lang="scss" scoped>
.benchmarks {
  &__title {
    @include heading-style;
    font-size: $font-size-base;
  }

  &__table {
    width: 100%;
    border-collapse: collapse;
    border: $border-style;

    th, td {
      padding: $space-sm $space-md;
      text-align: left;
      border-bottom: 1px solid $color-border-light;
      font-size: $font-size-sm;
    }

    th {
      background: #000000;
      color: #FFFFFF;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      font-size: $font-size-xs;
    }

    td:last-child {
      font-weight: 700;
    }
  }
}
</style>
