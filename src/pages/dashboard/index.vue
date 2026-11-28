<template>
  <section class="workspace-page">
    <WorkspaceHeading title="招聘概览">
      <div class="page-actions">
        <el-button :icon="Refresh" :loading="loading" @click="refresh">刷新数据</el-button>
        <router-link to="/candidates" class="candidate-entry"
          >查看候选人 <el-icon><Right /></el-icon
        ></router-link>
      </div>
    </WorkspaceHeading>
    <el-alert
      v-if="error"
      :title="error"
      type="error"
      show-icon
      :closable="false"
      class="trend-error"
    />
    <div class="metrics">
      <article class="metric metric-featured">
        <div class="metric-heading">
          <el-icon data-icon-tone="blue" aria-hidden="true"><Files /></el-icon>近 7 天新增投递
        </div>
        <div class="metric-value">{{ metricValue(total) }}<small>份</small></div>
        <div v-if="!loading && !error && peak" class="mini-series" aria-hidden="true">
          <i
            v-for="(count, i) in chartCounts"
            :key="i"
            :style="{ height: (count / peak) * 100 + '%' }"
          />
        </div>
      </article>
      <article class="metric">
        <div class="metric-heading">
          <el-icon data-icon-tone="teal" aria-hidden="true"><DataLine /></el-icon>日均投递
        </div>
        <div class="metric-value">{{ metricValue(average) }}<small>份 / 天</small></div>
      </article>
      <article class="metric">
        <div class="metric-heading">
          <el-icon data-icon-tone="orange" aria-hidden="true"><TopRight /></el-icon>单日最高
        </div>
        <div class="metric-value">{{ metricValue(peak) }}<small>份</small></div>
      </article>
    </div>
    <div class="analysis-grid">
      <section class="content-panel trend-panel" aria-labelledby="trend-title">
        <header class="panel-title">
          <h2 id="trend-title">投递趋势</h2>
          <span class="chart-key">新增投递</span>
        </header>
        <div
          ref="chartEl"
          class="trend-chart"
          role="img"
          aria-label="近七天每日新增投递折线图，具体数值见每日明细"
          v-loading="loading"
        />
        <p v-if="!loading && !error && total === 0" class="trend-empty">近 7 天暂无新增投递。</p>
      </section>
      <section class="content-panel daily-panel">
        <header class="panel-title">
          <h2>每日明细</h2>
          <span class="unit">单位：份</span>
        </header>
        <el-skeleton v-if="loading" animated :rows="5" />
        <ul v-else-if="!error && chartDays.length">
          <li v-for="(day, i) in chartDays" :key="day">
            <time :datetime="day">{{ shortDay(day) }}</time>
            <span class="bar-track" aria-hidden="true"
              ><i :style="{ width: (peak ? ((chartCounts[i] || 0) / peak) * 100 : 0) + '%' }"
            /></span>
            <b>{{ chartCounts[i] }}</b>
          </li>
        </ul>
        <p v-else class="empty-state">{{ error ? '明细暂不可用' : '暂无投递数据' }}</p>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import WorkspaceHeading from '@/components/common/WorkspaceHeading.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { Refresh, Files, DataLine, TopRight, Right } from '@element-plus/icons-vue'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { getLatest7DaysCandidates } from '@/apis/dashboard/api'
import { apiErrorMessage } from '@/apis/common/request'

echarts.use([LineChart, GridComponent, TooltipComponent, CanvasRenderer])

const loading = ref(false)
const error = ref<string | null>(null)

const chartEl = ref<HTMLDivElement | null>(null)
let chart: echarts.ECharts | null = null

const chartDays = ref<string[]>([])
const chartCounts = ref<number[]>([])
const total = computed(() => chartCounts.value.reduce((sum, count) => sum + count, 0))

const peak = computed(() => Math.max(0, ...chartCounts.value))
const average = computed(() =>
  chartDays.value.length ? Number((total.value / chartDays.value.length).toFixed(1)) : 0,
)
const shortDay = (value: string) => value.slice(5).replace('-', '/')
const metricValue = (value: number) =>
  loading.value || error.value || !chartDays.value.length ? '—' : value
let observer: ResizeObserver | undefined

const renderChart = () => {
  if (!chartEl.value) return

  if (!chart) {
    chart = echarts.init(chartEl.value)
  }

  const theme = getComputedStyle(chartEl.value)
  const color = (name: string) => theme.getPropertyValue('--workspace-' + name).trim()
  chart.setOption({
    animation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: color('surface'),
      borderWidth: 1,
      borderColor: color('border'),
      textStyle: {
        color: color('ink'),
      },
      axisPointer: {
        type: 'line',
        lineStyle: {
          color: color('muted'),
          width: 1,
        },
      },
    },
    grid: {
      left: 16,
      right: 16,
      top: 22,
      bottom: 18,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: chartDays.value,
      axisLine: {
        show: false,
      },
      axisTick: {
        show: false,
      },
      axisLabel: {
        formatter: shortDay,
        color: color('muted'),
      },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLine: {
        show: false,
      },
      axisTick: {
        show: false,
      },
      splitLine: {
        lineStyle: {
          color: color('border'),
          type: 'dashed',
        },
      },
      axisLabel: {
        color: color('muted'),
      },
    },
    series: [
      {
        name: '新增投递',
        type: 'line',
        smooth: false,
        data: chartCounts.value,
        showSymbol: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: {
          width: 3,
          color: color('signal'),
        },
        itemStyle: {
          color: color('signal'),
        },
        emphasis: {
          focus: 'series',
          itemStyle: {
            borderColor: color('tint'),
            borderWidth: 2,
          },
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: echarts.color.modifyAlpha(color('signal'), 0.24) },
            { offset: 1, color: echarts.color.modifyAlpha(color('signal'), 0.015) },
          ]),
        },
      },
    ],
  })
}

const refresh = async () => {
  loading.value = true
  error.value = null

  try {
    const data = await getLatest7DaysCandidates()

    chartDays.value = data.map((item) => item.day)
    chartCounts.value = data.map((item) => item.count)

    await nextTick()
    renderChart()
  } catch (err) {
    chart?.clear()
    error.value = apiErrorMessage(err, '获取近 7 天候选人趋势失败，请稍后重试。')
  } finally {
    loading.value = false
  }
}

const handleResize = () => {
  chart?.resize()
}

onMounted(() => {
  observer = new ResizeObserver(handleResize)
  if (chartEl.value) observer.observe(chartEl.value)
  void refresh()
})

onBeforeUnmount(() => {
  observer?.disconnect()
  chart?.dispose()
  chart = null
})
</script>

<style scoped>
.candidate-entry {
  background: var(--workspace-accent);
  color: var(--workspace-action-ink);
  border-radius: var(--radius-control);
  padding: 7px 14px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 550;
}
.candidate-entry:hover {
  background: var(--el-color-primary-dark-2);
}
.metrics {
  display: grid;
  grid-template-columns: 1.15fr 1fr 1fr;
  gap: 0;
  margin-bottom: 20px;
  overflow: hidden;
  border: 1px solid var(--workspace-border);
  border-radius: var(--radius-panel);
  background: var(--workspace-surface);
}
.metric {
  position: relative;
  min-width: 0;
  padding: 16px 24px;
}
.metric + .metric {
  border-left: 1px solid var(--workspace-border);
}
.metric-heading {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 13px;
  font-weight: 600;
}
.metric-heading .el-icon {
  font-size: 17px;
  color: var(--icon-fg);
}
.metric-value {
  font-family: var(--workspace-mono);
  font-size: clamp(32px, 3vw, 46px);
  font-weight: 620;
  letter-spacing: -0.055em;
  line-height: 1.25;
  color: var(--workspace-ink);
  margin: 12px 0 0;
  font-variant-numeric: tabular-nums;
}
.metric-value small {
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
  margin-left: 8px;
}
.unit {
  color: var(--workspace-muted);
  font-size: 12px;
}
.metric-featured {
  background: var(--workspace-subtle);
  overflow: hidden;
}
.mini-series {
  display: flex;
  gap: 4px;
  align-items: end;
  width: 24%;
  max-width: 86px;
  height: 52px;
  position: absolute;
  bottom: 24px;
  right: 20px;
}
.mini-series i {
  flex: 1;
  min-height: 2px;
  background: var(--workspace-signal);
  opacity: 0.45;
  border-radius: 3px 3px 0 0;
}
.analysis-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(230px, 0.87fr);
  gap: 20px;
}
.trend-panel,
.daily-panel {
  padding: 24px;
}
.panel-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}
.panel-title h2 {
  font-size: 17px;
  color: var(--workspace-ink);
  font-weight: 650;
}
.chart-key {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--workspace-muted);
}
.chart-key::before {
  content: '';
  width: 16px;
  height: 3px;
  border-radius: 3px;
  background: var(--workspace-signal);
}
.trend-chart {
  height: 290px;
  width: 100%;
}
.daily-panel ul {
  padding: 0;
  margin: 0;
  list-style: none;
}
.daily-panel li {
  display: grid;
  grid-template-columns: 44px 1fr 28px;
  gap: 12px;
  align-items: center;
  min-height: 40px;
  border-top: 1px solid var(--workspace-border);
  font-variant-numeric: tabular-nums;
}
.daily-panel time {
  color: var(--workspace-muted);
  font-size: 13px;
}
.daily-panel b {
  text-align: right;
}
.bar-track {
  display: block;
  height: 5px;
  border-radius: 4px;
  background: var(--workspace-subtle);
}
.bar-track i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--el-color-primary-light-5);
}
.trend-empty {
  color: var(--workspace-muted);
  text-align: center;
  font-size: 13px;
}
.trend-error {
  margin-bottom: 16px;
}
@media (max-width: 1050px) {
  .analysis-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .metric {
    padding: 16px;
  }
}
@media (max-width: 640px) {
  .metrics {
    grid-template-columns: 1fr 1fr;
    gap: 0;
  }
  .metric-featured {
    grid-column: 1/-1;
    border-bottom: 1px solid var(--workspace-border);
  }
  .mini-series {
    width: 35%;
    max-width: 120px;
  }
  .trend-panel,
  .daily-panel {
    padding: 16px;
  }
  .trend-chart {
    height: 240px;
  }
}
</style>
