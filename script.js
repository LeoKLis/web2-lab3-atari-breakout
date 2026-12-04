cbreakout = document.getElementById("cbreakout")
ctx = cbreakout.getContext("2d")

const screenWidth = 800
const screenHeight = 600

const brickWidth = 50
const brickHeight = 20
const brickStartX = 15
const brickStartY = 20

const paddleWidth = 90
const paddleHeight = 10
const paddleInitialX = screenWidth / 2 - paddleWidth / 2
const paddleInitialY = screenHeight - 30
const paddleSpeed = 400

const ballSize = 10
const ballSpeed = 300
const ballInitialX = screenWidth / 2 - ballSize / 2
const ballInitialY = paddleInitialY - ballSize

// Helpers
function clearBg(color = "black") {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, screenWidth, screenHeight)
}

function initBricks() {
    const colors = ["#993300", "#FF0000", "#FF99CC", "#00FF00", "#FFFF99"]
    let brickArr = []
    for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 10; j++) {
            brickArr.push({ 
                x: brickStartX + j * (brickWidth + 30),
                y: brickStartY + i * (brickHeight + 15),
                color: colors[i],
                active: true
            })
        }
    }
    return brickArr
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
    let brickArr = initBricks();
    let paddle = { x: paddleInitialX, y: paddleInitialY }
    let ball = { x: ballInitialX, y: ballInitialY, vx: ballSpeed, vy: -ballSpeed }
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
        time = timestamp;

        // Collisions
        if (ball.x <= 0) {
            ball.vx *= -1
        } else if (ball.x + ballSize >= screenWidth) {
            ball.vx *= -1
        }
        if (ball.y <= 0) {
            ball.vy *= -1
        } else if (ball.y + ballSize >= screenHeight) {
            // Loss
            ball.vx = 0
            ball.vy = 0
        }

        // Input
        if (movePaddleLeft && paddle.x >= 0) paddle.x -= paddleSpeed * deltaTime
        if (movePaddleRight && paddle.x + paddleWidth <= screenWidth) paddle.x += paddleSpeed * deltaTime

        // Ball
        ball.x += ball.vx * deltaTime
        ball.y += ball.vy * deltaTime

        if (ball.x >= paddle.x && ball.x <= paddle.x + paddleWidth) {
            if (ball.y + ballSize >= paddle.y && ball.y <= paddle.y + paddleHeight) {
                ball.vy *= -1
            }
        }

        // Rendering
        clearBg()
        for (let brick of brickArr) {
            if (!brick.active) continue
            ctx.fillStyle = brick.color
            ctx.fillRect(brick.x, brick.y, brickWidth, brickHeight)
        }
        ctx.fillStyle = "gray"
        ctx.fillRect(paddle.x, paddle.y, paddleWidth, paddleHeight)
        ctx.fillStyle = "white"
        ctx.fillRect(ball.x, ball.y, ballSize, ballSize)
        requestAnimationFrame(update)
    }
    requestAnimationFrame(update)
}

let gameState = startScreen
gameState()