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
const initialBallSpeed = 380
const ballInitialX = screenWidth / 2 - ballSize / 2
const ballInitialY = paddleInitialY - ballSize - 5

const numBrickCols = 10
const numBrickRows = 5
const brickRowColors = ["#993300", "#FF0000", "#FF99CC", "#00FF00", "#FFFF99"]

// Helpers
function clearBg(color = "black") {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, screenWidth, screenHeight)
}

function drawBevelRect(x, y, width, height, color) {
    const bev = 4;
    ctx.fillStyle = color
    ctx.fillRect(x, y, width, height)

    ctx.fillStyle = "rgba(255, 255, 255, 0.4)"
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + width, y)
    ctx.lineTo(x + width - bev, y + bev)
    ctx.lineTo(x + bev, y + bev)
    ctx.lineTo(x + bev, y + height - bev)
    ctx.lineTo(x, y + height)
    ctx.closePath()
    ctx.fill()

    // Donji i desni rub
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.beginPath();
    ctx.moveTo(x + width, y);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.lineTo(x + bev, y + height - bev);
    ctx.lineTo(x + width - bev, y + height - bev);
    ctx.lineTo(x + width - bev, y + bev);
    ctx.closePath();
    ctx.fill();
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
            let collisionLen = null
            const lUp = obj1.y - (obj2.y + obj2.height)
            const lDown = (obj1.y + obj1.height) - obj2.y
            const lLeft = obj1.x - (obj2.x + obj2.width)
            const lRight = (obj1.x + obj1.width) - obj2.x
            const lMin = Math.min(Math.abs(lUp), Math.abs(lDown), Math.abs(lLeft), Math.abs(lRight))
            if (Math.abs(lUp) === lMin) {
                collisionSide = "up"
                collisionLen = lUp
            }
            else if (Math.abs(lDown) === lMin) {
                collisionSide = "down"
                collisionLen = lDown
            }
            else if (Math.abs(lLeft) === lMin) {
                collisionSide = "left"
                collisionLen = lLeft
            }
            else if (Math.abs(lRight) === lMin) {
                collisionSide = "right"
                collisionLen = lRight
            }

            return { side: collisionSide, len: collisionLen }
        }
    }
    return null
}

function initBricks() {
    let bricks = []
    for (let i = 0; i < numBrickRows; i++) {
        for (let j = 0; j < numBrickCols; j++) {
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
    const maxScore = parseInt(localStorage.getItem("maxScore") ?? "0")
    const paddle = { x: paddleInitialX, y: paddleInitialY }
    const randNum = Math.random()
    const angle = randNum < 0.5 ? Math.PI / 4 : Math.PI * 3 / 4
    let ballSpeed = initialBallSpeed
    const initBallSpeedX = ballSpeed * Math.cos(angle)
    const initBallSpeedY = ballSpeed * Math.sin(angle)
    const ball = { x: ballInitialX, y: ballInitialY, vx: initBallSpeedX, vy: -initBallSpeedY }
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
            ball.x = 0
            ball.vx *= -1
        } 
        if (ball.x + ballSize >= screenWidth && ball.vx > 0) {
            ball.x = screenWidth - ballSize
            ball.vx *= -1
        }
        if (ball.y <= 0 && ball.vy < 0) {
            ball.y = 0
            ball.vy *= -1
        }
        if (ball.y + ballSize >= screenHeight && ball.vy > 0) { // Loss
            if (score > maxScore) {
                localStorage.setItem("maxScore", score.toString())
            }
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
        if (paddleBallColSide) {
            // TODO: set ball position to paddle surface
            if (paddleBallColSide.side === "up" && ball.vy < 0) {
                ball.y -= paddleBallColSide.len
                ball.vy *= -1
            } else if (paddleBallColSide.side === "down" && ball.vy > 0) {
                let ballPlacementPercentage = (ball.x - (paddle.x + paddleWidth / 2) + ballSize / 2) / (paddleWidth / 2)
                let ballSpeedAngle = Math.atan2(ball.vy, ball.vx) - Math.PI / 6 * ballPlacementPercentage
                // ballSpeedAngle = Math.min(Math.max(ballSpeedAngle, Math.PI * 5 / 6), Math.PI * 1 / 6)
                ball.vx = ballSpeed * Math.cos(ballSpeedAngle)
                ball.vy = ballSpeed * Math.sin(ballSpeedAngle)
                console.log(ballSpeedAngle)
                ball.y -= paddleBallColSide.len
                ball.vy *= -1
            } else if (paddleBallColSide.side === "left" && ball.vx < 0) {
                ball.x -= paddleBallColSide.len
                ball.vx *= -1
            } 
            else if (paddleBallColSide.side === "right" && ball.vx > 0) {
                ball.x -= paddleBallColSide.len
                ball.vx *= -1
            }
        }

        // Bricks + ball (AABB)
        for (let brick of bricks) {
            if (!brick.active) continue;
            const brickBallColSide = detectAABB(
                {x: ball.x, y: ball.y, width: ballSize, height: ballSize},
                {x: brick.x, y: brick.y, width: brickWidth, height: brickHeight}
            )
            if (brickBallColSide === null) continue
            if (brickBallColSide.side === "up" && ball.vy < 0) {
                ball.y -= brickBallColSide.len
                ball.vy *= -1
            }
            else if (brickBallColSide.side === "down" && ball.vy > 0) {
                ball.y -= brickBallColSide.len
                ball.vy *= -1
            }
            else if (brickBallColSide.side === "left" && ball.vx < 0) {
                ball.x -= brickBallColSide.len
                ball.vx *= -1
            }
            else if (brickBallColSide.side === "right" && ball.vx > 0) {
                ball.x -= brickBallColSide.len
                ball.vx *= -1
            }
            ballSpeed += 3
            ballSpeedAngle = Math.atan2(ball.vy, ball.vx)
            ball.vx = ballSpeed * Math.cos(ballSpeedAngle)
            ball.vy = ballSpeed * Math.sin(ballSpeedAngle)
            brick.active = false
            score += 1
            if (score >= bricks.length) {
                if (score > maxScore) {
                    localStorage.setItem("maxScore", score.toString())
                }
                gameState = youWin
                gameState()
                return
            }
            break
        }

        // Rendering
        clearBg()
        ctx.fillStyle = "white"
        ctx.textBaseline = "top"
        ctx.textAlign = "left"
        ctx.fillText(`${score}`, 20, 20)
        ctx.textAlign = "right"
        ctx.fillText(`${maxScore}`, screenWidth - 100, 20)
        for (let brick of bricks) {
            if (!brick.active) continue
            drawBevelRect(brick.x, brick.y, brickWidth, brickHeight, brick.color)
        }
        drawBevelRect(paddle.x, paddle.y, paddleWidth, paddleHeight, "gray")
        drawBevelRect(ball.x, ball.y, ballSize, ballSize, "white")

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