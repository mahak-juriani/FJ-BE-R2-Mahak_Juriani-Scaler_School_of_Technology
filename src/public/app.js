async function login() {

    const payload = {

        email:
            document.getElementById(
                'email'
            ).value,

        password:
            document.getElementById(
                'password'
            ).value

    }

    console.log(payload)

    const res =

        await fetch(

            '/api/auth/login',

            {

                method: 'POST',

                headers: {

                    'Content-Type':
                        'application/json'

                },

                body:
                    JSON.stringify(
                        payload
                    )

            }

        )

    const data =

        await res.json()

    console.log(data)

    if (

        data.token

    ) {

        localStorage.setItem(

            'token',

            data.token

        )

        window.location =

            '/dashboard.html'

    }

    else {

        alert(

            data.message

            ||

            'Login failed'

        )

    }

}

async function registerUser() {

    const name =

        prompt(
            'Enter name'
        )

    const res =

        await fetch(

            '/api/auth/register',

            {

                method: 'POST',

                headers: {

                    'Content-Type':
                        'application/json'

                },

                body:
                    JSON.stringify({

                        name,

                        email:
                            document.getElementById(
                                'email'
                            ).value,

                        password:
                            document.getElementById(
                                'password'
                            ).value

                    })

            }

        )

    const data =
        await res.json()

    alert(

        data.message

        ||

        'Registered'

    )

}