import { chooseHint, solver, type Board } from './rules.ts'

// Keep the full search off the animation thread on larger boards.
self.onmessage = ({ data }: MessageEvent<{
  fish: number[]; giants: boolean; columns: Board; legacy: boolean; goal: number; left: number
}>) => {
  const {fish, giants, columns, legacy, goal, left} = data
  self.postMessage(chooseHint(solver(fish,giants,legacy),columns,goal,left))
}
