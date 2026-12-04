cbreakout = document.getElementById("cbreakout")
ctx = cbreakout.getContext("2d")

const screenWidth = cbreakout.width
const screenHeight = cbreakout.height

const brickWidth = 50
const brickHeight = 20
const brickStartX = 15
const brickStartY = 60

const paddleWidth = 90
const paddleHeight = 10
const paddleInitialX = screenWidth / 2 - paddleWidth / 2
const paddleInitialY = screenHeight - 30
const paddleSpeed = 400

const ballSize = 10
const ballSpeed = 500
const ballInitialX = screenWidth / 2 - ballSize / 2
const ballInitialY = paddleInitialY - ballSize

const numBricksX = 10
const numBricksY = 5
const brickRowColors = ["#993300", "#FF0000", "#FF99CC", "#00FF00", "#FFFF99"]

// Helpers
function clearBg(color = "black") {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, screenWidth, screenHeight)
}

/**
 * Detects collision between two objects via AABB method
 * @param {{x: number, y: number, width: number, height: number}} obj1 
 * @param {{x: number, y: number, width: number, height: number}} obj2 
 * @returns side that two objects collided with relative to obj1 (left, right, up, down or null)
 */
function detectAABB(obj1, obj2) {
    if (obj1.x + obj1.width >= obj2.x && obj1.x <= obj2.x + obj2.width) {
        if (obj1.y <= obj2.y + obj2.height && obj1.y + obj1.height >= obj2.y) {
            let collisionSide = null
            const lUp = Math.abs(obj1.y - (obj2.y + obj2.height))
            const lDown = Math.abs((obj1.y + obj1.height) - obj2.y)
            const lLeft = Math.abs(obj1.x - (obj2.x + obj2.width))
            const lRight = Math.abs((obj1.x + obj1.width) - obj2.x)
            const lMin = Math.min(lUp, lDown, lLeft, lRight)
            if (lUp === lMin) collisionSide = "up"
            else if (lDown === lMin) collisionSide = "down"
            else if (lLeft === lMin) collisionSide = "left"
            else if (lRight === lMin) collisionSide = "right"

            return collisionSide
        }
    }
    return null
}

function initBricks() {
    let bricks = []
    for (let i = 0; i < numBricksY; i++) {
        for (let j = 0; j < numBricksX; j++) {
            bricks.push({ 
                x: brickStartX + j * (brickWidth + 30),
                y: brickStartY + i * (brickHeight + 15),
                color: brickRowColors[i],
                active: true
            })
        }
    }
    return bricks
}

// Game states
function startScreen() {
    clearBg()

    ctx.fillStyle = "white"
    ctx.font = "bold 36px Verdana"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    let x = screenWidth / 2
    let y = screenHeight / 2
    ctx.fillText("BREAKOUT", x, y)

    ctx.font = "bold 18px Verdana"
    // Half of title(36px), 10px diff and half of "Press SPACE..."(18px)
    ctx.fillText("Press SPACE to begin", x, y + 36/2 + 10 + 18/2)

    function handleSpacePress(ev) {
        if (ev.code === "Space") {
            document.removeEventListener("keydown", handleSpacePress)
            gameState = startGame
            gameState()
        }
    }

    document.addEventListener("keydown", handleSpacePress)
}

function startGame() {
    let time = undefined
    let bricks = initBricks()
    let score = 0
    const maxScore = bricks.length
    const paddle = { x: paddleInitialX, y: paddleInitialY }
    const ball = { x: ballInitialX, y: ballInitialY, vx: ballSpeed, vy: -ballSpeed }
    let movePaddleLeft = false
    let movePaddleRight = false
    function handlePaddleKeyPress(ev) {
        if (ev.key === "ArrowLeft") movePaddleLeft = ev.type === "keydown" ? true : false
        if (ev.key === "ArrowRight") movePaddleRight = ev.type === "keydown" ? true : false
    }
    addEventListener("keydown", handlePaddleKeyPress)
    addEventListener("keyup", handlePaddleKeyPress)
    function update(timestamp) {
        // Time
        if (!time) time = timestamp
        const deltaTime = (timestamp - time) / 1000
        time = timestamp

        // Input
        if (movePaddleLeft && paddle.x >= 0) paddle.x -= paddleSpeed * deltaTime
        if (movePaddleRight && paddle.x + paddleWidth <= screenWidth) paddle.x += paddleSpeed * deltaTime

        // Ball
        ball.x += ball.vx * deltaTime
        ball.y += ball.vy * deltaTime

        // Collisions
        // Window borders
        if (ball.x <= 0 && ball.vx < 0) {
            ball.vx *= -1
        } 
        if (ball.x + ballSize >= screenWidth && ball.vx > 0) {
            ball.vx *= -1
        }
        if (ball.y <= 0 && ball.vy < 0) {
            ball.vy *= -1
        }
        if (ball.y + ballSize >= screenHeight && ball.vy > 0) {
            // Loss
            // ball.vy *= -1
            removeEventListener("keydown", handlePaddleKeyPress)
            removeEventListener("keyup", handlePaddleKeyPress)
            gameState = gameOver
            gameState()
            return
        }

        // Paddle + ball (TODO: impl ball direction change)
        const paddleBallColSide = detectAABB(
            { x: ball.x, y: ball.y, width: ballSize, height: ballSize },
            { x: paddle.x, y: paddle.y, width: paddleWidth, height: paddleHeight }
        )
        if (paddleBallColSide === "up" && ball.vy < 0) ball.vy *= -1
        else if (paddleBallColSide === "down" && ball.vy > 0) ball.vy *= -1
        else if (paddleBallColSide === "left" && ball.vx < 0) ball.vx *= -1
        else if (paddleBallColSide === "right" && ball.vx > 0) ball.vx *= -1


        // Bricks + ball (AABB)
        for (let brick of bricks) {
            if (!brick.active) continue;
            const brickBallColSide = detectAABB(
                {x: ball.x, y: ball.y, width: ballSize, height: ballSize},
                {x: brick.x, y: brick.y, width: brickWidth, height: brickHeight}
            )
            if (brickBallColSide === null) continue

            if (brickBallColSide === "up" && ball.vy < 0) ball.vy *= -1
            else if (brickBallColSide === "down" && ball.vy > 0) ball.vy *= -1
            else if (brickBallColSide === "left" && ball.vx < 0) ball.vx *= -1
            else if (brickBallColSide === "right" && ball.vx > 0) ball.vx *= -1
            brick.active = false
            score += 1
            if (score >= maxScore) {
                gameState = youWin
                gameState()
                return
            }
            break
        }

        // Rendering
        clearBg()
        for (let brick of bricks) {
            if (!brick.active) continue
            ctx.fillStyle = brick.color
            ctx.fillRect(brick.x, brick.y, brickWidth, brickHeight)
        }
        ctx.fillStyle = "gray"
        ctx.fillRect(paddle.x, paddle.y, paddleWidth, paddleHeight)
        ctx.fillStyle = "white"
        ctx.fillRect(ball.x, ball.y, ballSize, ballSize)
        ctx.textBaseline = "top"
        ctx.textAlign = "left"
        ctx.fillText(`${score}`, 20, 20)
        ctx.textAlign = "right"
        ctx.fillText(`${maxScore}`, screenWidth - 100, 20)

        requestAnimationFrame(update)
    }
    requestAnimationFrame(update)
}

function gameOver() {
    clearBg()
    ctx.fillStyle = "yellow"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = "bold 40px Verdana"
    ctx.fillText("GAME OVER", screenWidth / 2, screenHeight / 2)
    function handleSpacePress(ev) {
        if (ev.code === "Space") {
            removeEventListener("keydown", handleSpacePress)
            gameState = startScreen
            gameState()
        }
    }
    addEventListener("keydown", handleSpacePress)
}

function youWin() {
    clearBg()
    ctx.fillStyle = "yellow"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = "bold 40px Verdana"
    ctx.fillText("YOU WON!", screenWidth / 2, screenHeight / 2)
    function handleSpacePress(ev) {
        if (ev.code === "Space") {
            removeEventListener("keydown", handleSpacePress)
            gameState = startScreen
            gameState()
        }
    }
    addEventListener("keydown", handleSpacePress)
}

let gameState = startScreen
gameState()